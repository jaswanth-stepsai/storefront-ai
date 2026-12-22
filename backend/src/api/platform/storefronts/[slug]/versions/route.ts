import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { newId, q, q1 } from "../../../../../platform/db";
import { accountOf } from "../../../../../platform/auth";
import { storefrontFor } from "../../../../../platform/storefronts";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return res.status(404).json({ message: "Storefront not found.", friendly: true });
  res.json({ versions: await q("SELECT id,note,created_at FROM storefront_versions WHERE storefront_id=$1 ORDER BY created_at DESC LIMIT 50", [f.id]) });
}

// Restoring keeps history: the old design becomes the newest version.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return res.status(404).json({ message: "Storefront not found.", friendly: true });
  const v = await q1("SELECT * FROM storefront_versions WHERE id=$1 AND storefront_id=$2", [(req.body as { id?: string })?.id, f.id]);
  if (!v) return res.status(404).json({ message: "That version doesn't exist.", friendly: true });
  await q("UPDATE storefronts SET spec=$2, name=$3, updated_at=now() WHERE id=$1", [f.id, JSON.stringify(v.spec), v.spec.name]);
  await q("INSERT INTO storefront_versions (id,storefront_id,spec,note) VALUES ($1,$2,$3,$4)", [newId("ver"), f.id, JSON.stringify(v.spec), `Restored: ${v.note || "earlier design"}`.slice(0, 120)]);
  res.json({ ok: true });
}
