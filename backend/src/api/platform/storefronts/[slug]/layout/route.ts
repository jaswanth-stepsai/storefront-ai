import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import type { Msg } from "../../../../../generation/llm";
import { accountOf } from "../../../../../platform/auth";
import { tryLayout } from "../../../../../platform/layouts";
import { tooMuchAi } from "../../../../../platform/limits";
import { storefrontFor, UserError } from "../../../../../platform/storefronts";

// One round of making a layout: {section} or {part} says for what, "talk" is the conversation, "from" the version to go on from.
// Nothing is saved to the design; the answer's id shows the layout in the preview.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const me = accountOf(req).id;
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return res.status(404).json({ message: "Storefront not found.", friendly: true });
  const b = (req.body || {}) as Record<string, unknown>;
  const text = (k: string, max = 60) => (typeof b[k] === "string" && b[k] ? (b[k] as string).slice(0, max) : undefined);
  const talk = (Array.isArray(b.talk) ? b.talk : []).slice(-12).flatMap((m): Msg[] => (typeof m?.content === "string" && m.content.trim() ? [{ role: m.role === "assistant" ? "assistant" : "user", content: m.content.trim().slice(0, 1500) }] : []));
  if (talk.at(-1)?.role !== "user") return res.status(400).json({ message: "Describe the layout you'd like.", friendly: true });
  if (tooMuchAi(res, me)) return;
  try { res.json(await tryLayout(me, f, { part: text("part"), section: text("section"), from: text("from"), outline: text("outline", 8000), talk })); }
  catch (e) {
    if (e instanceof UserError) return res.status(e.status).json({ message: e.message, friendly: true });
    console.error("layout failed", e);
    res.status(500).json({ message: "That didn't work. Please try again.", friendly: true });
  }
}
