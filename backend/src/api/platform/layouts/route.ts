import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { accountOf } from "../../../platform/auth";
import { listLayouts, saveLayout } from "../../../platform/layouts";
import { UserError } from "../../../platform/storefronts";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.json({ layouts: await listLayouts(accountOf(req).id) });
}

// Keeps a layout that was tried: {id, name}, with "replace" to update one saved before and "use" to put it in that storefront's draft.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const b = (req.body || {}) as Record<string, unknown>;
  const text = (k: string) => (typeof b[k] === "string" && b[k] ? (b[k] as string) : undefined);
  try { res.json({ layout: await saveLayout(accountOf(req), { id: text("id") ?? "", name: text("name") ?? "", replace: text("replace"), use: text("use") }) }); }
  catch (e) { if (!(e instanceof UserError)) throw e; res.status(e.status).json({ message: e.message, friendly: true }); }
}
