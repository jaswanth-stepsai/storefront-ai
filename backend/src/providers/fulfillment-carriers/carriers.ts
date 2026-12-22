// Carrier adapters: each turns a store's saved keys into live rates and (where supported) shipment booking.
export type Parcel = { grams: number; from_pin: string; to_pin: string; to_country: string; cod: number; value: number };
export type Rate = { amount: number; currency?: string };
export type Booking = { awb?: string; label_url?: string; tracking_url?: string; raw?: unknown };
type Cfg = Record<string, string>;
export type Carrier = {
  id: string; options: { id: string; name: string }[];
  rate(cfg: Cfg, optionId: string, p: Parcel): Promise<Rate>;
  book?(cfg: Cfg, optionId: string, order: { id: string; name: string; phone: string; address: string; city: string; state: string; pin: string; country: string; items: string; value: number; cod: number; grams: number }): Promise<Booking>;
};

const fail = (who: string, d: any, status: number) => new Error(`${who}: ${d?.message || d?.error || d?.errors?.[0]?.message || status}`);

// Delhivery (https://track.delhivery.com). Token auth. md: S surface, E express.
export const delhivery: Carrier = {
  id: "delhivery",
  options: [{ id: "delhivery-surface", name: "Delhivery Surface" }, { id: "delhivery-express", name: "Delhivery Express" }],
  async rate(cfg, optionId, p) {
    const base = process.env.DELHIVERY_API_BASE || "https://track.delhivery.com";
    const q = new URLSearchParams({ md: optionId.endsWith("express") ? "E" : "S", ss: "Delivered", d_pin: p.to_pin, o_pin: cfg.origin_pincode || p.from_pin, cgm: String(Math.max(1, Math.round(p.grams))), pt: p.cod ? "COD" : "Pre-paid", cod: String(p.cod || 0) });
    const r = await fetch(`${base}/api/kinko/v1/invoice/charges/.json?${q}`, { headers: { authorization: `Token ${cfg.api_token}` } });
    const d: any = await r.json().catch(() => ({}));
    if (!r.ok) throw fail("Delhivery", d, r.status);
    const row = Array.isArray(d) ? d[0] : d;
    const amount = Number(row?.total_amount);
    if (!Number.isFinite(amount)) throw new Error("Delhivery doesn't deliver to that pincode.");
    return { amount, currency: "inr" };
  },
  async book(cfg, optionId, o) {
    const base = process.env.DELHIVERY_API_BASE || "https://track.delhivery.com";
    const data = { shipments: [{ name: o.name, add: o.address, pin: o.pin, city: o.city, state: o.state, country: o.country || "India", phone: o.phone, order: o.id, payment_mode: o.cod ? "COD" : "Prepaid", cod_amount: o.cod || 0, total_amount: o.value, products_desc: o.items, weight: o.grams, shipping_mode: optionId.endsWith("express") ? "Express" : "Surface" }], pickup_location: { name: cfg.pickup_location } };
    const r = await fetch(`${base}/api/cmu/create.json`, { method: "POST", headers: { authorization: `Token ${cfg.api_token}`, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ format: "json", data: JSON.stringify(data) }) });
    const d: any = await r.json().catch(() => ({}));
    const awb = d?.packages?.[0]?.waybill;
    if (!r.ok || !awb) throw fail("Delhivery", { message: d?.rmk || d?.packages?.[0]?.remarks?.[0] }, r.status);
    return { awb, label_url: `${base}/api/p/packing_slip?wbns=${awb}`, tracking_url: `https://www.delhivery.com/track/package/${awb}`, raw: d };
  },
};

// FedEx (https://developer.fedex.com), OAuth then Rates and Transit Times. Live rates only for now.
export const fedex: Carrier = {
  id: "fedex",
  options: [{ id: "fedex-priority", name: "FedEx International Priority" }, { id: "fedex-economy", name: "FedEx International Economy" }, { id: "fedex-ground", name: "FedEx Ground" }],
  async rate(cfg, optionId, p) {
    const base = process.env.FEDEX_API_BASE || (cfg.environment === "Test" ? "https://apis-sandbox.fedex.com" : "https://apis.fedex.com");
    const t = await fetch(`${base}/oauth/token`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "client_credentials", client_id: cfg.client_id, client_secret: cfg.client_secret }) });
    const tok: any = await t.json().catch(() => ({}));
    if (!t.ok) throw fail("FedEx", tok, t.status);
    const service = { "fedex-priority": "INTERNATIONAL_PRIORITY", "fedex-economy": "INTERNATIONAL_ECONOMY", "fedex-ground": "FEDEX_GROUND" }[optionId];
    const r = await fetch(`${base}/rate/v1/rates/quotes`, { method: "POST", headers: { authorization: `Bearer ${tok.access_token}`, "content-type": "application/json", "x-locale": "en_US" },
      body: JSON.stringify({ accountNumber: { value: cfg.account_number }, requestedShipment: { shipper: { address: { postalCode: cfg.origin_postal, countryCode: cfg.origin_country || "IN" } }, recipient: { address: { postalCode: p.to_pin, countryCode: p.to_country.toUpperCase() } }, pickupType: "USE_SCHEDULED_PICKUP", serviceType: service, packagingType: "YOUR_PACKAGING", rateRequestType: ["ACCOUNT"], requestedPackageLineItems: [{ weight: { units: "KG", value: Math.max(0.1, p.grams / 1000) } }] } }) });
    const d: any = await r.json().catch(() => ({}));
    if (!r.ok) throw fail("FedEx", d, r.status);
    const rd = d?.output?.rateReplyDetails?.[0]?.ratedShipmentDetails?.[0];
    const amount = Number(rd?.totalNetCharge ?? rd?.totalNetFedExCharge);
    if (!Number.isFinite(amount)) throw new Error("FedEx has no rate for that address.");
    return { amount, currency: String(rd?.currency || "").toLowerCase() || undefined };
  },
};

export const CARRIERS: Record<string, Carrier> = { delhivery, fedex };
