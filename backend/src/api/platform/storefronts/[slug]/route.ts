import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q } from "../../../../platform/db";
import { accountOf } from "../../../../platform/auth";
import { dropUnusedMedia } from "../../../../platform/media";
import { saveDraft, storefrontFor, storefrontView, UserError } from "../../../../platform/storefronts";
import { normalizeSpec } from "../../../../generation/spec";

const notFound = (res: MedusaResponse) => res.status(404).json({ message: "Storefront not found.", friendly: true });

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return notFound(res);
  res.json({ storefront: storefrontView(f) });
}

export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return notFound(res);
  const { name, status, spec, rev } = (req.body || {}) as { name?: string; status?: string; spec?: unknown; rev?: number };
  if (name?.trim()) await q("UPDATE storefronts SET name=$2, updated_at=now() WHERE id=$1", [f.id, name.trim()]);
  if (status === "live" || status === "paused") await q("UPDATE storefronts SET status=$2, updated_at=now() WHERE id=$1", [f.id, status]);
  if (spec) {
    let next;
    try { next = normalizeSpec(spec); } catch { return res.status(400).json({ message: "Keep at least one section on the home page.", friendly: true }); }
    try { await saveDraft(f.id, next, "Edited by hand", Number.isInteger(rev) ? rev : undefined, true); }
    catch (e) { if (e instanceof UserError) return res.status(e.status).json({ message: e.message, friendly: true }); throw e; }
  }
  res.json({ storefront: storefrontView(await storefrontFor(accountOf(req), req.params.slug)) });
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return notFound(res);
  if (f.owner_id !== accountOf(req).id) return res.status(403).json({ message: "Only the owner can delete a storefront.", friendly: true });
  await dropUnusedMedia(f.id, true);
  await q("DELETE FROM storefronts WHERE id=$1", [f.id]);
  res.json({ ok: true });
}
