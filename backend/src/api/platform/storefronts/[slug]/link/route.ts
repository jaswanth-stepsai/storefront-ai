import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q } from "../../../../../platform/db";
import { accountOf } from "../../../../../platform/auth";
import { linkStorefront, storefrontFor, storefrontView, UserError } from "../../../../../platform/storefronts";

export async function PUT(req: MedusaRequest, res: MedusaResponse) {
  const a = accountOf(req);
  const f = await storefrontFor(a, req.params.slug);
  if (!f) return res.status(404).json({ message: "Storefront not found.", friendly: true });
  const { store, sales_channel_id } = (req.body || {}) as { store?: string; sales_channel_id?: string };
  if (!store) return res.status(400).json({ message: "Choose a store.", friendly: true });
  try { await linkStorefront(req.scope, a, f, store, sales_channel_id); }
  catch (e) {
    if (e instanceof UserError) return res.status(e.status).json({ message: e.message, friendly: true });
    console.error("link failed", e);
    return res.status(500).json({ message: "We couldn't connect the store. Please try again.", friendly: true });
  }
  res.json({ storefront: storefrontView(await storefrontFor(a, req.params.slug)) });
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const a = accountOf(req);
  const f = await storefrontFor(a, req.params.slug);
  if (!f) return res.status(404).json({ message: "Storefront not found.", friendly: true });
  await q("UPDATE storefronts SET store_id=NULL, sales_channel_id=NULL, publishable_key=NULL, updated_at=now() WHERE id=$1", [f.id]);
  res.json({ storefront: storefrontView(await storefrontFor(a, req.params.slug)) });
}
