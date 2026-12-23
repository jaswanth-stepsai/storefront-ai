import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q } from "../../../platform/db";
import { accountOf } from "../../../platform/auth";
import { tooMuchAi } from "../../../platform/limits";
import { createStorefront, storefrontView, UserError } from "../../../platform/storefronts";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const a = accountOf(req);
  const rows = await q(
    `SELECT f.id,f.slug,f.name,f.status,f.created_at,f.updated_at,f.sales_channel_id,f.spec->'theme' AS theme,f.spec->>'tagline' AS tagline,s.slug AS store_slug,s.name AS store_name
     FROM storefronts f LEFT JOIN stores s ON s.id=f.store_id
     WHERE f.owner_id=$1 OR f.store_id IN (SELECT store_id FROM store_members WHERE account_id=$1) ORDER BY f.created_at DESC`, [a.id]);
  res.json({ storefronts: rows.map((f) => ({ id: f.id, slug: f.slug, name: f.name, status: f.status, created_at: f.created_at, updated_at: f.updated_at, sales_channel_id: f.sales_channel_id, theme: f.theme, tagline: f.tagline, store: f.store_slug ? { slug: f.store_slug, name: f.store_name } : null })) });
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if ((req.body as { brief?: string })?.brief?.trim() && tooMuchAi(res, accountOf(req).id)) return;
  try { res.json({ storefront: storefrontView(await createStorefront(req.scope, accountOf(req), (req.body || {}) as never)) }); }
  catch (e) {
    if (e instanceof UserError) return res.status(e.status).json({ message: e.message, friendly: true });
    console.error("create storefront failed", e);
    res.status(500).json({ message: "We couldn't create the storefront. Please try again.", friendly: true });
  }
}
