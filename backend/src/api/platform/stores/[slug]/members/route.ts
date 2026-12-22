import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q, q1 } from "../../../../../platform/db";
import { accountOf } from "../../../../../platform/auth";
import { storeFor } from "../../../../../platform/storefronts";

const members = (storeId: string) =>
  q("SELECT a.id,a.email,a.name,m.role,m.created_at FROM store_members m JOIN accounts a ON a.id=m.account_id WHERE m.store_id=$1 ORDER BY m.created_at", [storeId]);

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const s = await storeFor(accountOf(req), req.params.slug);
  if (!s) return res.status(404).json({ message: "Store not found.", friendly: true });
  res.json({ members: await members(s.id) });
}

// Adding someone gives them access to the store. Their own Medusa user inside the store is created the first time they open it.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const a = accountOf(req);
  const s = await storeFor(a, req.params.slug);
  if (!s) return res.status(404).json({ message: "Store not found.", friendly: true });
  if (s.owner_id !== a.id) return res.status(403).json({ message: "Only the owner can add people.", friendly: true });
  const email = String((req.body as { email?: string })?.email || "").trim().toLowerCase();
  const who = await q1("SELECT id FROM accounts WHERE email=$1", [email]);
  if (!who) return res.status(404).json({ message: "No account with that email yet. Ask them to sign up first.", friendly: true });
  await q("INSERT INTO store_members (store_id,account_id,role) VALUES ($1,$2,'admin') ON CONFLICT DO NOTHING", [s.id, who.id]);
  res.json({ members: await members(s.id) });
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const a = accountOf(req);
  const s = await storeFor(a, req.params.slug);
  if (!s) return res.status(404).json({ message: "Store not found.", friendly: true });
  const id = String((req.body as { account_id?: string })?.account_id || "");
  if (s.owner_id !== a.id) return res.status(403).json({ message: "Only the owner can remove people.", friendly: true });
  if (id === s.owner_id) return res.status(400).json({ message: "The owner can't be removed.", friendly: true });
  await q("DELETE FROM store_members WHERE store_id=$1 AND account_id=$2", [s.id, id]);
  res.json({ members: await members(s.id) });
}
