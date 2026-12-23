import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ensurePlatform, newId, q, q1 } from "../../../../platform/db";
import { tooMany } from "../../../../platform/limits";
import { becomesStaff } from "../../../../platform/secrets";
import { hashPassword, signAccountToken } from "../../../../platform/auth";

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  await ensurePlatform();
  const { email, name, password } = (req.body || {}) as Record<string, string>;
  if (!email?.includes("@") || !name?.trim() || (password || "").length < 8)
    return res.status(400).json({ message: "Enter your name, a valid email and a password of at least 8 characters.", friendly: true });
  if (tooMany(res, [[`signup:${req.ip}`, 60, 60]])) return;
  if (await q1("SELECT 1 FROM accounts WHERE email=$1", [email.toLowerCase()]))
    return res.status(409).json({ message: "An account with this email already exists. Try signing in.", friendly: true });
  const id = newId("acc");
  const staff = becomesStaff(email.toLowerCase(), !(await q1("SELECT 1 FROM accounts LIMIT 1")));
  await q("INSERT INTO accounts (id,email,name,password_hash,is_staff) VALUES ($1,$2,$3,$4,$5)", [id, email.toLowerCase(), name.trim(), await hashPassword(password), staff]);
  res.json({ token: signAccountToken(id), account: { id, email: email.toLowerCase(), name: name.trim(), is_staff: staff } });
}
