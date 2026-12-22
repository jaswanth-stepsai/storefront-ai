import { createHmac, timingSafeEqual } from "node:crypto";
import { AbstractPaymentProvider, MedusaError, ModuleProvider, Modules } from "@medusajs/framework/utils";
import { notSetUp, storeConfig } from "../route";

// Razorpay (Orders API, https://razorpay.com/docs/api/orders/). Built per store from the keys that store saved.
// Flow: initiate creates a Razorpay order and hands its id and the public key id to the storefront; the shopper pays in
// Razorpay's popup; the storefront then starts a new session carrying the payment id and signature, which authorize verifies.
const API = () => process.env.RAZORPAY_API_BASE || "https://api.razorpay.com";
const ZERO = new Set(["jpy", "krw", "vnd", "clp", "pyg", "ugx", "xof", "xaf"]), THREE = new Set(["kwd", "bhd", "omr", "jod", "tnd"]);
const toMinor = (amount: unknown, cur: string) => {
  const a = amount as { numeric?: number; value?: string | number };
  const n = Number(a?.numeric ?? a?.value ?? amount); const c = cur.toLowerCase(); return Math.round(n * (ZERO.has(c) ? 1 : THREE.has(c) ? 1000 : 100)); };
const hmac = (secret: string, text: string | Buffer) => createHmac("sha256", secret).update(text).digest("hex");
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
type Cfg = { key_id: string; key_secret: string; webhook_secret?: string; capture?: string };

async function call(cfg: Cfg, method: string, path: string, body?: unknown) {
  const r = await fetch(API() + path, { method, headers: { "content-type": "application/json", authorization: "Basic " + Buffer.from(`${cfg.key_id}:${cfg.key_secret}`).toString("base64") }, body: body ? JSON.stringify(body) : undefined });
  const d: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, `Razorpay: ${d?.error?.description || r.status}`);
  return d;
}

// statuses and actions are plain strings here; the base class types them as enums
const Base: any = AbstractPaymentProvider;
class RazorpayProvider extends Base {
  static identifier = "razorpay";
  static validateOptions() {}
  async cfg(): Promise<Cfg> {
    const { cfg } = await storeConfig("razorpay", "Razorpay");
    if (!cfg?.key_id || !cfg.key_secret) throw notSetUp("Razorpay");
    return cfg as unknown as Cfg;
  }
  async initiatePayment({ currency_code, amount, data, context }: any) {
    const cfg = await this.cfg();
    // second call, after the shopper paid: keep the order and carry the proof of payment
    if (data?.razorpay_payment_id) return { id: data.razorpay_order_id, data: { ...data, key_id: cfg.key_id }, status: "pending" };
    const o = await call(cfg, "POST", "/v1/orders", { amount: toMinor(amount, currency_code), currency: String(currency_code).toUpperCase(), payment_capture: cfg.capture === "when you mark it paid" ? 0 : 1, receipt: String(context?.idempotency_key || "").slice(0, 40) || undefined, notes: { session_id: context?.idempotency_key } });
    return { id: o.id, data: { razorpay_order_id: o.id, key_id: cfg.key_id, amount: o.amount, currency: o.currency }, status: "pending" };
  }
  async authorizePayment({ data }: any) {
    const cfg = await this.cfg();
    const { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig } = data || {};
    if (!pid || !sig) return { status: "requires_more", data };
    if (!same(hmac(cfg.key_secret, `${oid}|${pid}`), String(sig))) return { status: "error", data: { ...data, error: "The payment could not be verified." } };
    const p = await call(cfg, "GET", `/v1/payments/${pid}`);
    return { status: p.status === "captured" ? "captured" : p.status === "authorized" ? "authorized" : "error", data: { ...data, razorpay_payment_id: pid, payment_status: p.status } };
  }
  async capturePayment({ data }: any) {
    const cfg = await this.cfg();
    const pid = data?.razorpay_payment_id;
    if (!pid) throw new MedusaError(MedusaError.Types.INVALID_DATA, "No Razorpay payment to capture.");
    const p = await call(cfg, "GET", `/v1/payments/${pid}`);
    if (p.status === "captured") return { data: { ...data, payment_status: "captured" } };
    const c = await call(cfg, "POST", `/v1/payments/${pid}/capture`, { amount: p.amount, currency: p.currency });
    return { data: { ...data, payment_status: c.status } };
  }
  async refundPayment({ amount, data }: any) {
    const cfg = await this.cfg();
    const pid = data?.razorpay_payment_id;
    const p = await call(cfg, "GET", `/v1/payments/${pid}`);
    await call(cfg, "POST", `/v1/payments/${pid}/refund`, { amount: toMinor(amount, p.currency) });
    return { data };
  }
  async cancelPayment({ data }: any) { return { data }; }
  async deletePayment({ data }: any) { return { data }; }
  async retrievePayment({ data }: any) { const cfg = await this.cfg(); return { data: data?.razorpay_order_id ? { ...data, order: await call(cfg, "GET", `/v1/orders/${data.razorpay_order_id}`) } : data }; }
  async updatePayment({ data }: any) { return { data, status: "pending" }; }
  async getPaymentStatus({ data }: any) {
    if (!data?.razorpay_payment_id) return { status: "pending", data };
    const p = await call(await this.cfg(), "GET", `/v1/payments/${data.razorpay_payment_id}`);
    return { status: p.status === "captured" ? "captured" : p.status === "authorized" ? "authorized" : p.status === "failed" ? "error" : "pending", data };
  }
  async getWebhookActionAndData({ data, rawData, headers }: any) {
    const cfg = await this.cfg();
    const raw = Buffer.isBuffer(rawData) ? rawData : Buffer.from(typeof rawData === "string" ? rawData : JSON.stringify(data));
    if (!cfg.webhook_secret || !same(hmac(cfg.webhook_secret, raw), String(headers?.["x-razorpay-signature"] || ""))) return { action: "not_supported" };
    const pay = data?.payload?.payment?.entity;
    const session_id = pay?.notes?.session_id;
    if (!session_id) return { action: "not_supported" };
    const info = { session_id, amount: pay.amount / 100 };
    if (data.event === "payment.captured") return { action: "captured", data: info };
    if (data.event === "payment.authorized") return { action: "authorized", data: info };
    if (data.event === "payment.failed") return { action: "failed", data: info };
    return { action: "not_supported" };
  }
}
export default ModuleProvider(Modules.PAYMENT, { services: [RazorpayProvider as any] });
