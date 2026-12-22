import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q, q1 } from "../../../platform/db";
import { accountOf, checkPassword, hashPassword } from "../../../platform/auth";

export const GET = (req: MedusaRequest, res: MedusaResponse) => res.json({ account: accountOf(req) });

export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  const a = accountOf(req);
  const { name, current_password, new_password } = (req.body || {}) as Record<string, string>;
  if (name?.trim()) await q("UPDATE accounts SET name=$2 WHERE id=$1", [a.id, name.trim()]);
  if (new_password) {
    const row = await q1("SELECT password_hash FROM accounts WHERE id=$1", [a.id]);
    if (!(await checkPassword(current_password || "", row.password_hash))) return res.status(400).json({ message: "Your current password is not right.", friendly: true });
    if (new_password.length < 8) return res.status(400).json({ message: "Use at least 8 characters for the new password.", friendly: true });
    await q("UPDATE accounts SET password_hash=$2 WHERE id=$1", [a.id, await hashPassword(new_password)]);
  }
  res.json({ account: await q1("SELECT id,email,name,is_staff FROM accounts WHERE id=$1", [a.id]) });
}
