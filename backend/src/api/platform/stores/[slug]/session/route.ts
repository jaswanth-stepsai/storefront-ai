import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { accountOf } from "../../../../../platform/auth";
import { storeSession } from "../../../../../platform/stores";

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const s = await storeSession(req.scope, req.params.slug, accountOf(req));
  if (!s) return res.status(404).json({ message: "Store not found.", friendly: true });
  res.json(s);
}
