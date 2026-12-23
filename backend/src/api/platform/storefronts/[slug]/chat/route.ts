import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q } from "../../../../../platform/db";
import { accountOf } from "../../../../../platform/auth";
import { tooMuchAi } from "../../../../../platform/limits";
import { chat, storefrontFor, UserError } from "../../../../../platform/storefronts";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return res.status(404).json({ message: "Storefront not found.", friendly: true });
  res.json({ messages: await q("SELECT role,content,created_at FROM chat_messages WHERE storefront_id=$1 ORDER BY created_at", [f.id]) });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const a = accountOf(req);
  const f = await storefrontFor(a, req.params.slug);
  if (!f) return res.status(404).json({ message: "Storefront not found.", friendly: true });
  const message = String((req.body as { message?: string })?.message || "").trim();
  if (!message) return res.status(400).json({ message: "Write what you'd like to change.", friendly: true });
  if (tooMuchAi(res, a.id)) return;
  try { res.json({ message: await chat(req.scope, a, f, message) }); }
  catch (e) {
    if (e instanceof UserError) return res.status(e.status).json({ message: e.message, friendly: true });
    console.error("chat failed", e);
    res.status(500).json({ message: "That change didn't work. Please try again.", friendly: true });
  }
}
