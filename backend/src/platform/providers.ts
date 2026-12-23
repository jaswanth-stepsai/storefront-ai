import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { q, q1 } from "./db";
import { forgetStore } from "../tenancy/registry";

// Keys a store saved for the providers it connects (see catalog.ts). Medusa's own Stripe and our Razorpay and carrier
// providers are built per store at the moment of use from these (see src/providers). Secrets are encrypted at rest and never sent back.
import { providerOf, CATALOG } from "./catalog";

// ---- encryption
const key = () => createHash("sha256").update(process.env.PROVIDER_SECRET || process.env.JWT_SECRET || "supersecret").digest();
const seal = (o: object) => { const iv = randomBytes(12); const c = createCipheriv("aes-256-gcm", key(), iv); const b = Buffer.concat([c.update(JSON.stringify(o), "utf8"), c.final()]); return [iv, c.getAuthTag(), b].map((x) => x.toString("base64")).join("."); };
const open = (s: string) => { const [iv, tag, b] = s.split(".").map((x) => Buffer.from(x, "base64")); const d = createDecipheriv("aes-256-gcm", key(), iv); d.setAuthTag(tag); return JSON.parse(Buffer.concat([d.update(b), d.final()]).toString("utf8")); };

// ---- read for use by providers (cached a minute; saving drops the cache at once)
const cache = new Map<string, { at: number; cfg: Record<string, string> | null }>();
export async function getConfig(slug: string, kind: string): Promise<Record<string, string> | null> {
  const id = `${slug}:${kind}`, hit = cache.get(id);
  if (hit && Date.now() - hit.at < 60_000) return hit.cfg;
  const row = await q1("SELECT p.config FROM store_providers p JOIN stores s ON s.id=p.store_id WHERE s.slug=$1 AND p.kind=$2", [slug, kind]);
  const cfg = row ? open(row.config) : null;
  cache.set(id, { at: Date.now(), cfg });
  return cfg;
}

// ---- read and write for the settings screen
const mask = (v: string) => (v.length > 8 ? `••••${v.slice(-4)}` : "••••");
export async function viewProviders(storeId: string, slug: string) {
  const rows = await q("SELECT kind, config FROM store_providers WHERE store_id=$1", [storeId]);
  const base = process.env.PUBLIC_API_URL || "http://localhost:9000";
  return CATALOG.map((p) => {
    const saved = rows.find((r) => r.kind === p.id);
    const cfg = saved ? open(saved.config) : {};
    return {
      ...p, connected: !!saved,
      values: Object.fromEntries(p.fields.map((f) => [f.key, f.secret ? (cfg[f.key] ? mask(cfg[f.key]) : "") : cfg[f.key] ?? ""])),
      ...(p.id === "stripe" ? { webhook_url: `${base}/hooks/payment/stripe_stripe?store=${slug}` } : {}),
      ...(p.id === "razorpay" ? { webhook_url: `${base}/hooks/payment/razorpay_razorpay?store=${slug}` } : {}),
    };
  });
}

export async function saveProvider(storeId: string, slug: string, id: string, input: Record<string, string>) {
  const p = providerOf(id);
  if (!p || p.status !== "ready") throw Object.assign(new Error("That provider isn't available yet."), { friendly: true });
  const row = await q1("SELECT config FROM store_providers WHERE store_id=$1 AND kind=$2", [storeId, id]);
  const old = row ? open(row.config) : {};
  const next: Record<string, string> = {};
  for (const f of p.fields) {
    const v = String(input[f.key] ?? "").trim();
    // a masked or empty secret means "keep what is saved"
    next[f.key] = f.secret && (!v || v.startsWith("••••")) ? old[f.key] ?? "" : v;
    if (!next[f.key] && !f.optional) throw Object.assign(new Error(`Fill in "${f.label}".`), { friendly: true });
  }
  await q("INSERT INTO store_providers (store_id,kind,config) VALUES ($1,$2,$3) ON CONFLICT (store_id,kind) DO UPDATE SET config=$3, updated_at=now()", [storeId, id, seal(next)]);
  cache.delete(`${slug}:${id}`);
  forgetStore(slug);
  return !row; // connected for the first time
}

export async function removeProvider(storeId: string, slug: string, id: string) {
  await q("DELETE FROM store_providers WHERE store_id=$1 AND kind=$2", [storeId, id]);
  cache.delete(`${slug}:${id}`);
}

// every provider this store has connected, e.g. to offer its carriers as shipping options
export async function connected(slug: string, category: "payment" | "shipping"): Promise<string[]> {
  const rows = await q("SELECT p.kind FROM store_providers p JOIN stores s ON s.id=p.store_id WHERE s.slug=$1", [slug]);
  return rows.map((r) => r.kind).filter((k) => providerOf(k)?.category === category);
}
