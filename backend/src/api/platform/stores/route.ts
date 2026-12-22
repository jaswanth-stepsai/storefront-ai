import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q } from "../../../platform/db";
import { accountOf } from "../../../platform/auth";
import { createStore } from "../../../platform/stores";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const a = accountOf(req);
  const stores = await q(
    `SELECT s.id,s.slug,s.name,s.status,s.created_at,m.role,
       (SELECT count(*)::int FROM storefronts f WHERE f.store_id=s.id) AS storefront_count
     FROM stores s JOIN store_members m ON m.store_id=s.id WHERE m.account_id=$1 ORDER BY s.created_at DESC`, [a.id]);
  res.json({ stores });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { name } = (req.body || {}) as { name?: string };
  if (!name?.trim()) return res.status(400).json({ message: "Give your store a name.", friendly: true });
  try {
    res.json({ store: await createStore(req.scope, accountOf(req), name.trim()) });
  } catch (e) {
    console.error("create store failed", e);
    res.status(500).json({ message: "We couldn't create the store. Please try again.", friendly: true });
  }
}
