import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q } from "../../../../platform/db";
import { accountOf } from "../../../../platform/auth";

// Platform staff: every store with its owner and size.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!accountOf(req).is_staff) return res.status(403).json({ message: "This area is for platform staff.", friendly: true });
  const stores = await q(`SELECT s.id,s.slug,s.name,s.status,s.created_at,s.last_used_at,a.email AS owner_email,
      (SELECT count(*)::int FROM storefronts f WHERE f.store_id=s.id) AS storefront_count,
      COALESCE((SELECT sum(pg_total_relation_size(c.oid))::bigint FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='store_'||s.slug AND c.relkind='r'),0) AS bytes
    FROM stores s JOIN accounts a ON a.id=s.owner_id ORDER BY s.created_at DESC`);
  const [totals] = await q("SELECT (SELECT count(*)::int FROM accounts) AS accounts, (SELECT count(*)::int FROM storefronts) AS storefronts");
  res.json({ stores: stores.map((s) => ({ ...s, bytes: Number(s.bytes) })), ...totals });
}
