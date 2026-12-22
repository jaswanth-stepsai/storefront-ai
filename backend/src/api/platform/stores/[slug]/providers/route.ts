import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { accountOf } from "../../../../../platform/auth";
import { storeFor } from "../../../../../platform/storefronts";
import { viewProviders } from "../../../../../platform/providers";

// What this store has connected (secrets are never sent back, only the last four characters).
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const s = await storeFor(accountOf(req), req.params.slug);
  if (!s) return res.status(404).json({ message: "Store not found.", friendly: true });
  res.json({ providers: await viewProviders(s.id, s.slug) });
}
