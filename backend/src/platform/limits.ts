import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

// How many times something may happen in a stretch of time.
// shortcut: counts live in this process, move them to Redis when the backend runs as more than one copy.
const seen = new Map<string, { n: number; until: number }>();
export function allow(key: string, max: number, minutes: number, now = Date.now()) {
  if (seen.size > 50_000) for (const [k, v] of seen) if (v.until <= now) seen.delete(k);
  const hit = seen.get(key);
  if (!hit || hit.until <= now) { seen.set(key, { n: 1, until: now + minutes * 60_000 }); return true; }
  return ++hit.n <= max;
}
export const forget = (key: string) => seen.delete(key);

// Answers "too many" and returns true when any of the limits is passed.
export function tooMany(res: MedusaResponse, limits: [key: string, max: number, minutes: number][], message = "Too many tries. Please wait a few minutes and try again.") {
  if (limits.map(([k, n, m]) => allow(k, n, m)).every(Boolean)) return false;
  res.status(429).json({ message, friendly: true });
  return true;
}
export const tooMuchAi = (res: MedusaResponse, accountId: string) => tooMany(res, [[`ai:${accountId}`, 60, 60]], "You've used AI a lot this hour. Please try again later.");

// Medusa's own sign-in routes (shoppers and store users). The address can be faked with a header, the email cannot.
export function limitSignIn(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  const email = String((req.body as { email?: unknown })?.email ?? "").toLowerCase().slice(0, 200);
  if (!tooMany(res, [[`auth:${req.headers["x-store"]}:${email}`, 20, 15], [`auth-ip:${req.ip}`, 100, 15]])) next();
}
