import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { accountOf } from "../../../../platform/auth";
import { removeLayout } from "../../../../platform/layouts";

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  await removeLayout(accountOf(req).id, req.params.id);
  res.json({ ok: true });
}
