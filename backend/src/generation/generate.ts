import { llmJson, newSession, type Msg } from "./llm";
import { DESIGN_GUIDE, PAGES_GUIDE, normalizeProducts, normalizeSpec, type ProductInput, type Spec } from "./spec";

const RULES = `Rules:
- Reply with ONE JSON object only, no prose outside it.
- Write specific, believable copy for this exact business. No lorem ipsum, no emoji, no placeholder brand names like "Brand".
- Choose a template, palette and font that fit the business. Keep text readable against the background.
- Prices are plain USD numbers.`;

const SYSTEM = `You are the design engine of a store builder. A merchant describes a business; you design a complete, realistic online store for it as JSON.\n${RULES}`;

export type Generated = { message: string; spec: Spec; products: ProductInput[]; collections: string[] };

async function ask<T>(messages: Msg[], session: string, parse: (raw: Record<string, unknown>) => T): Promise<T> {
  let lastError = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    const msgs: Msg[] = lastError ? [...messages, { role: "user", content: `Your previous reply was invalid: ${lastError}. Reply again with the corrected JSON object only.` }] : messages;
    try {
      return parse((await llmJson(msgs, session)) as Record<string, unknown>);
    } catch (e) {
      lastError = (e as Error).message;
      if (/AI service returned/.test(lastError)) throw e;
    }
  }
  throw new Error("The AI could not produce a valid design. Please try again or rephrase.");
}

const names = (raw: unknown) => (Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string" && !!x.trim()).slice(0, 6) : []);

export async function generateStore(brief: string): Promise<Generated> {
  const session = newSession();
  const design = ask(
    [{ role: "system", content: `${SYSTEM}\n${DESIGN_GUIDE}` }, { role: "user", content: `Merchant brief: ${brief}` }],
    session,
    (raw) => ({
      message: typeof raw.message === "string" ? raw.message : "Your store is ready.",
      spec: normalizeSpec(raw.spec),
      products: normalizeProducts(raw.products),
      collections: names(raw.collections),
    }),
  );
  // Content pages are written in parallel; if this fails the store still gets sensible default pages.
  const pages = ask(
    [{ role: "system", content: `${SYSTEM}\n${PAGES_GUIDE}` }, { role: "user", content: `Merchant brief: ${brief}` }],
    session,
    (raw) => { if (!Array.isArray(raw.pages) || !raw.pages.length) throw new Error("no pages"); return raw.pages; },
  ).catch(() => null);
  const [d, p] = await Promise.all([design, pages]);
  if (p) d.spec = normalizeSpec({ ...d.spec, pages: p });
  return d;
}

export function editStore(spec: Spec, history: { role: string; content: string }[], request: string, session: string): Promise<Generated> {
  const past = history.slice(-8).map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.content }) as Msg);
  return ask(
    [
      { role: "system", content: `${SYSTEM}\nYou are editing an existing store. The spec format is:\n${DESIGN_GUIDE}\nPage format: {"slug","title","sections":[...]} in spec.pages.` },
      { role: "user", content: `Current store spec:\n${JSON.stringify(spec)}` },
      ...past,
      {
        role: "user",
        content: `Merchant request: ${request}\n\nReturn {"message": short friendly summary of what you changed, "spec": the FULL updated spec including "pages" (keep everything the merchant did not ask to change), "products": [] (only NEW products to add, if asked), "collections": [] (only NEW collection names, if asked)}.`,
      },
    ],
    session,
    (raw) => ({
      message: typeof raw.message === "string" ? raw.message : "Done.",
      spec: normalizeSpec(raw.spec, spec.pages),
      products: normalizeProducts(raw.products),
      collections: names(raw.collections),
    }),
  );
}
