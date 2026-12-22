import { randomBytes, scrypt as _scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import jwt from "jsonwebtoken";
import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { q1 } from "./db";

const scrypt = promisify(_scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
const SECRET = () => process.env.ACCOUNT_JWT_SECRET || "dev-account-secret";

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await scrypt(pw, salt, 64)).toString("hex")}`;
}
export async function checkPassword(pw: string, stored: string) {
  const [s, h] = stored.split(":");
  const got = await scrypt(pw, Buffer.from(s, "hex"), 64);
  const want = Buffer.from(h, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

export const signAccountToken = (accountId: string) => jwt.sign({ sub: accountId, kind: "account" }, SECRET(), { expiresIn: "7d" });

export type Account = { id: string; email: string; name: string; is_staff: boolean };

// Platform routes: the account token is signed with a different secret from Medusa's, so it never works on Medusa routes.
export async function requireAccount(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  const h = req.headers.authorization || "";
  try {
    const p = jwt.verify(h.replace(/^Bearer /i, ""), SECRET()) as { sub: string; kind: string };
    if (p.kind !== "account") throw new Error("kind");
    const a = await q1<Account>("SELECT id,email,name,is_staff FROM accounts WHERE id=$1", [p.sub]);
    if (!a) throw new Error("gone");
    (req as any).account = a;
    return next();
  } catch {
    return res.status(401).json({ message: "Please sign in again.", friendly: true });
  }
}
export const accountOf = (req: MedusaRequest) => (req as any).account as Account;
