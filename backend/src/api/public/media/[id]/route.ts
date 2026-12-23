import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q1 } from "../../../../platform/db";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const m = await q1("SELECT mime,bytes FROM storefront_media WHERE id=$1", [req.params.id]);
  if (!m?.bytes) return res.status(404).end();
  res.setHeader("content-type", m.mime);
  res.setHeader("x-content-type-options", "nosniff");
  res.setHeader("cache-control", "public, max-age=31536000, immutable");
  res.send(m.bytes);
}
