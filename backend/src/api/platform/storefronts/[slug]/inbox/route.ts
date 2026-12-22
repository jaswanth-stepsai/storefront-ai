import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q } from "../../../../../platform/db";
import { accountOf } from "../../../../../platform/auth";
import { storefrontFor } from "../../../../../platform/storefronts";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return res.status(404).json({ message: "Storefront not found.", friendly: true });
  const [messages, signups] = await Promise.all([
    q("SELECT id,name,email,message,created_at FROM contact_messages WHERE storefront_id=$1 ORDER BY created_at DESC LIMIT 200", [f.id]),
    q("SELECT id,email,created_at FROM newsletter_signups WHERE storefront_id=$1 ORDER BY created_at DESC LIMIT 500", [f.id]),
  ]);
  res.json({ messages, signups });
}
