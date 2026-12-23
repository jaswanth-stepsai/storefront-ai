import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q, q1 } from "../../../../../platform/db";
import { accountOf } from "../../../../../platform/auth";
import { addVersion, readSpec, saveDraft, storefrontFor, workingSpec } from "../../../../../platform/storefronts";
import type { Spec } from "../../../../../generation/spec";

const gone = (res: MedusaResponse, what: string) => res.status(404).json({ message: what, friendly: true });

// Saved drafts and published versions are always listed; automatic history shows the most recent.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return gone(res, "Storefront not found.");
  res.json({ versions: await q(`(SELECT id,note,kind,created_at FROM storefront_versions WHERE storefront_id=$1 AND kind<>'auto' ORDER BY created_at DESC LIMIT 60)
    UNION ALL (SELECT id,note,kind,created_at FROM storefront_versions WHERE storefront_id=$1 AND kind='auto' ORDER BY created_at DESC LIMIT 30) ORDER BY created_at DESC`, [f.id]) });
}

// {save: name} keeps a named copy, {id} brings a version back into the draft, {remove: id} deletes a saved draft.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return gone(res, "Storefront not found.");
  const { id, save, remove } = (req.body || {}) as { id?: string; save?: string; remove?: string };
  if (save?.trim()) await addVersion(f.id, workingSpec(f), save.trim(), "saved");
  else if (remove) await q("DELETE FROM storefront_versions WHERE id=$1 AND storefront_id=$2 AND kind='saved'", [remove, f.id]);
  else {
    const v = await q1("SELECT * FROM storefront_versions WHERE id=$1 AND storefront_id=$2", [id, f.id]);
    if (!v) return gone(res, "That version doesn't exist.");
    await saveDraft(f.id, readSpec(v.spec) as Spec, `Brought back: ${v.note || "earlier design"}`);
  }
  res.json({ ok: true });
}
