import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q1 } from "../../../../platform/db";

// What a storefront needs to draw itself and talk to its store's Medusa Store API.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const f = await q1(
    `SELECT f.slug,f.name,f.spec,f.status,f.publishable_key,f.sales_channel_id,s.slug AS store_slug FROM storefronts f LEFT JOIN stores s ON s.id=f.store_id WHERE f.slug=$1`, [req.params.slug]);
  if (!f || f.status === "paused") return res.status(404).json({ message: "This storefront isn't available." });
  res.json({ slug: f.slug, name: f.name, spec: f.spec, store: f.store_slug, publishable_key: f.publishable_key, sales_channel_id: f.sales_channel_id });
}
