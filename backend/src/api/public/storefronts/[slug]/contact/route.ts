import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { newId, q, q1 } from "../../../../../platform/db";

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const f = await q1("SELECT id FROM storefronts WHERE slug=$1", [req.params.slug]);
  const { name, email, message } = (req.body || {}) as Record<string, string>;
  if (!f) return res.status(404).json({ message: "Not found" });
  if (!message?.trim()) return res.status(400).json({ message: "Please write a message." });
  await q("INSERT INTO contact_messages (id,storefront_id,name,email,message) VALUES ($1,$2,$3,$4,$5)", [newId("msg"), f.id, (name || "").slice(0, 200), (email || "").slice(0, 200), message.slice(0, 5000)]);
  res.json({ ok: true });
}
