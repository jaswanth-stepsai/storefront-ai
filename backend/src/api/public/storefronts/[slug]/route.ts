import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q1 } from "../../../../platform/db";
import { readSpec } from "../../../../platform/storefronts";

// What a storefront needs to draw itself and talk to its store's Medusa Store API.
// "name" shows the published design; "name~key" previews the draft, for people who have the key.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const [slug, key] = req.params.slug.split("~");
  const f = await q1(
    `SELECT f.name,f.spec,f.draft,f.preview_key,f.status,f.publishable_key,f.sales_channel_id,s.slug AS store_slug FROM storefronts f LEFT JOIN stores s ON s.id=f.store_id WHERE f.slug=$1`, [slug]);
  if (!f || (key ? key !== f.preview_key : f.status === "paused")) return res.status(404).json({ message: "This storefront isn't available." });
  res.json({ slug: req.params.slug, name: f.name, spec: readSpec(key ? f.draft ?? f.spec : f.spec), store: f.store_slug, publishable_key: f.publishable_key, sales_channel_id: f.sales_channel_id });
}
