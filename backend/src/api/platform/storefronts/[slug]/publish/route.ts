import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { accountOf } from "../../../../../platform/auth";
import { discardDraft, publish, storefrontFor, storefrontView } from "../../../../../platform/storefronts";

// Publish makes the draft live; {discard: true} throws the draft away.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return res.status(404).json({ message: "Storefront not found.", friendly: true });
  if ((req.body as { discard?: boolean })?.discard) await discardDraft(f.id);
  else await publish(f);
  res.json({ storefront: storefrontView(await storefrontFor(accountOf(req), req.params.slug)) });
}
