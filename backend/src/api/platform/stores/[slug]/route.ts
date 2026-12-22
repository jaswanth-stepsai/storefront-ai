import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { q } from "../../../../platform/db";
import { accountOf } from "../../../../platform/auth";
import { storeFor } from "../../../../platform/storefronts";
import { deleteStore, renameStore } from "../../../../platform/stores";
import { runWithTenant } from "../../../../tenancy/context";

// Store details, with the sales channels and publishable keys a storefront can connect to.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const s = await storeFor(accountOf(req), req.params.slug);
  if (!s) return res.status(404).json({ message: "Store not found.", friendly: true });
  const info = await runWithTenant(s.slug, async () => {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
    const { data: channels } = await query.graph({ entity: "sales_channel", fields: ["id", "name"] });
    const { data: keys } = await query.graph({ entity: "api_key", fields: ["id", "title", "type", "revoked_at", "sales_channels.id"], filters: { type: "publishable" } });
    const count = async (entity: string) => (await query.graph({ entity, fields: ["id"], pagination: { take: 1 } })).metadata?.count ?? 0;
    const [products, orders, customers] = await Promise.all([count("product"), count("order"), count("customer")]);
    return { stats: { products, orders, customers }, channels, keys: keys.filter((k: any) => !k.revoked_at).map((k: any) => ({ id: k.id, title: k.title, sales_channel_ids: (k.sales_channels ?? []).map((c: any) => c.id) })) };
  });
  const storefronts = await q("SELECT slug,name,status,sales_channel_id FROM storefronts WHERE store_id=$1 ORDER BY created_at DESC", [s.id]);
  res.json({ store: { id: s.id, slug: s.slug, name: s.name, status: s.status, created_at: s.created_at }, ...info, storefronts });
}

export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  const a = accountOf(req);
  const s = await storeFor(a, req.params.slug);
  if (!s) return res.status(404).json({ message: "Store not found.", friendly: true });
  if (s.owner_id !== a.id) return res.status(403).json({ message: "Only the owner can rename a store.", friendly: true });
  const name = String((req.body as { name?: string })?.name || "").trim();
  if (!name) return res.status(400).json({ message: "Give your store a name.", friendly: true });
  await renameStore(req.scope, s.slug, name);
  res.json({ ok: true });
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const a = accountOf(req);
  const s = await storeFor(a, req.params.slug);
  if (!s) return res.status(404).json({ message: "Store not found.", friendly: true });
  if (s.owner_id !== a.id) return res.status(403).json({ message: "Only the owner can delete a store.", friendly: true });
  await deleteStore(s.slug);
  res.json({ ok: true });
}
