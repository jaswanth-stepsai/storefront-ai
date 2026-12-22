import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q } from "../../../../platform/db";
import { accountOf } from "../../../../platform/auth";
import { storefrontFor, storefrontView } from "../../../../platform/storefronts";
import { normalizeSpec } from "../../../../generation/spec";
import { newId } from "../../../../platform/db";

const notFound = (res: MedusaResponse) => res.status(404).json({ message: "Storefront not found.", friendly: true });

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return notFound(res);
  res.json({ storefront: storefrontView(f) });
}

export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return notFound(res);
  const { name, status, spec } = (req.body || {}) as { name?: string; status?: string; spec?: unknown };
  if (name?.trim()) await q("UPDATE storefronts SET name=$2, updated_at=now() WHERE id=$1", [f.id, name.trim()]);
  if (status === "live" || status === "paused") await q("UPDATE storefronts SET status=$2, updated_at=now() WHERE id=$1", [f.id, status]);
  if (spec) {
    let next;
    try { next = normalizeSpec(spec); } catch { return res.status(400).json({ message: "That design isn't valid.", friendly: true }); }
    await q("UPDATE storefronts SET spec=$2, updated_at=now() WHERE id=$1", [f.id, JSON.stringify(next)]);
    await q("INSERT INTO storefront_versions (id,storefront_id,spec,note) VALUES ($1,$2,$3,'Edited by hand')", [newId("ver"), f.id, JSON.stringify(next)]);
  }
  res.json({ storefront: storefrontView(await storefrontFor(accountOf(req), req.params.slug)) });
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return notFound(res);
  if (f.owner_id !== accountOf(req).id) return res.status(403).json({ message: "Only the owner can delete a storefront.", friendly: true });
  await q("DELETE FROM storefronts WHERE id=$1", [f.id]);
  res.json({ ok: true });
}
