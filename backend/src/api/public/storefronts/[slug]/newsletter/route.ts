import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { newId, q, q1 } from "../../../../../platform/db";
import { tooMany } from "../../../../../platform/limits";

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const f = await q1("SELECT id FROM storefronts WHERE slug=$1", [req.params.slug]);
  const email = String((req.body as { email?: string })?.email || "").trim().toLowerCase();
  if (tooMany(res, [[`newsletter:${req.ip}:${req.params.slug}`, 20, 10]])) return;
  if (!f) return res.status(404).json({ message: "Not found" });
  if (!email.includes("@")) return res.status(400).json({ message: "Enter a valid email." });
  await q("INSERT INTO newsletter_signups (id,storefront_id,email) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING", [newId("sub"), f.id, email]);
  res.json({ ok: true });
}
