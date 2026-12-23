import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { accountOf } from "../../../../../../platform/auth";
import { storeFor } from "../../../../../../platform/storefronts";
import { offerPayment } from "../../../../../../platform/payments";
import { removeProvider, saveProvider } from "../../../../../../platform/providers";

async function owned(req: MedusaRequest, res: MedusaResponse) {
  const s = await storeFor(accountOf(req), req.params.slug);
  if (!s) { res.status(404).json({ message: "Store not found.", friendly: true }); return null; }
  if (s.owner_id !== accountOf(req).id) { res.status(403).json({ message: "Only the owner can change connections.", friendly: true }); return null; }
  return s;
}

export async function PUT(req: MedusaRequest, res: MedusaResponse) {
  const s = await owned(req, res); if (!s) return;
  try {
    if (await saveProvider(s.id, s.slug, req.params.kind, (req.body || {}) as Record<string, string>)) await offerPayment(req.scope, s.slug, req.params.kind, true);
    res.json({ ok: true });
  }
  catch (e) { const m = e as Error & { friendly?: boolean }; res.status(400).json({ message: m.friendly ? m.message : "That connection isn't available.", friendly: true }); }
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const s = await owned(req, res); if (!s) return;
  await offerPayment(req.scope, s.slug, req.params.kind, false);
  await removeProvider(s.id, s.slug, req.params.kind);
  res.json({ ok: true });
}
