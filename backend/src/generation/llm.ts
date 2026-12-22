import crypto from "node:crypto";

export type Msg = { role: "system" | "user" | "assistant"; content: string };

// Any OpenAI-compatible API. OpenCode Go needs a custom User-Agent and a session header.
export async function llmJson(messages: Msg[], sessionId: string): Promise<unknown> {
  const base = process.env.LLM_BASE_URL || "https://opencode.ai/inference/go/openai/v1";
  const sessionHeader = process.env.LLM_SESSION_HEADER;
  let extra: Record<string, string> = {};
  try { extra = JSON.parse(process.env.LLM_HEADERS || "{}"); } catch {}
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "user-agent": "storefront-ai/0.1.0",
      ...(process.env.LLM_API_KEY && { authorization: `Bearer ${process.env.LLM_API_KEY}` }),
      ...(sessionHeader && { [sessionHeader]: sessionId }),
      ...extra,
    },
    body: JSON.stringify({ model: process.env.LLM_MODEL || "deepseek-v4.1-flash", messages, response_format: { type: "json_object" } }),
    signal: AbortSignal.timeout(150_000),
  });
  if (!res.ok) throw new Error(`The AI service returned an error (${res.status}). Please try again.`);
  const data = await res.json();
  const text: string = data.choices?.[0]?.message?.content ?? "";
  return parseJson(text);
}

export function parseJson(text: string): unknown {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try { return JSON.parse(t); } catch {}
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
  throw new Error("The AI reply was not valid JSON");
}

export const newSession = () => crypto.randomUUID();
