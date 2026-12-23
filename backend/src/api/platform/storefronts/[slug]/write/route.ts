import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { accountOf } from "../../../../../platform/auth";
import { tooMuchAi } from "../../../../../platform/limits";
import { storefrontFor, UserError, write } from "../../../../../platform/storefronts";

// AI for one part: {section, page?, request} changes a section, {page?, request} adds one, {kind: "page", request} writes a page.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return res.status(404).json({ message: "Storefront not found.", friendly: true });
  const b = (req.body || {}) as Record<string, unknown>;
  const text = (k: string) => (typeof b[k] === "string" && b[k] ? (b[k] as string) : undefined);
  const request = text("request")?.trim().slice(0, 2000);
  if (!request) return res.status(400).json({ message: "Write what you'd like.", friendly: true });
  if (tooMuchAi(res, accountOf(req).id)) return;
  try { res.json(await write(f, { section: text("section"), page: text("page"), kind: text("kind"), request })); }
  catch (e) {
    if (e instanceof UserError) return res.status(e.status).json({ message: e.message, friendly: true });
    console.error("write failed", e);
    res.status(500).json({ message: "That didn't work. Please try again.", friendly: true });
  }
}
