import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import type { Spec } from "../../../../generation/spec";
import { q1 } from "../../../../platform/db";
import { tried } from "../../../../platform/layouts";
import { readSpec } from "../../../../platform/storefronts";

// What a storefront needs to draw itself and talk to its store's Medusa Store API.
// "name" shows the published design; "name~key" previews the draft, for people who have the key; "name~key~layout" shows the
// draft with a layout that is still being talked through.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const [slug, key, layout] = req.params.slug.split("~");
  const f = await q1(
    `SELECT f.id,f.name,f.spec,f.draft,f.preview_key,f.status,f.publishable_key,f.sales_channel_id,s.slug AS store_slug FROM storefronts f LEFT JOIN stores s ON s.id=f.store_id WHERE f.slug=$1`, [slug]);
  if (!f || (key ? key !== f.preview_key : f.status === "paused")) return res.status(404).json({ message: "This storefront isn't available." });
  const spec = readSpec(key ? f.draft ?? f.spec : f.spec) as Spec;
  res.json({ slug: req.params.slug, name: f.name, spec: key && layout ? await tried(f.id, layout, spec) : spec, store: f.store_slug, publishable_key: f.publishable_key, sales_channel_id: f.sales_channel_id });
}
