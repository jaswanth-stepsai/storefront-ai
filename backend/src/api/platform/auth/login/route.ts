import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ensurePlatform, q1 } from "../../../../platform/db";
import { forget, tooMany } from "../../../../platform/limits";
import { checkPassword, signAccountToken } from "../../../../platform/auth";

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  await ensurePlatform();
  const { email, password } = (req.body || {}) as Record<string, string>;
  const who = String(email || "").toLowerCase().slice(0, 200);
  if (tooMany(res, [[`login:${who}`, 10, 15], [`login-ip:${req.ip}`, 100, 15]])) return;
  const a = await q1("SELECT * FROM accounts WHERE email=$1", [who]);
  if (!a || !(await checkPassword(String(password || ""), a.password_hash)))
    return res.status(401).json({ message: "Wrong email or password.", friendly: true });
  forget(`login:${who}`);
  res.json({ token: signAccountToken(a.id), account: { id: a.id, email: a.email, name: a.name, is_staff: a.is_staff } });
}
