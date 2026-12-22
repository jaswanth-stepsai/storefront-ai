import { AbstractFulfillmentProviderService, MedusaError, ModuleProvider, Modules } from "@medusajs/framework/utils";
import { currentTenant } from "../../tenancy/context";
import { connected, getConfig } from "../../platform/providers";
import { CARRIERS, type Parcel } from "./carriers";

// One fulfillment provider that offers the carriers the asking store has connected (Delhivery, FedEx, ...).
// A merchant makes shipping options from it in the Admin like for any provider; price and booking use that store's own keys.
const slug = () => { const t = currentTenant(); if (!t) throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "No store selected."); return t.slug; };
const carrierOf = (optionId: string) => Object.values(CARRIERS).find((c) => c.options.some((o) => o.id === optionId));

class Carriers extends AbstractFulfillmentProviderService {
  static identifier = "carriers";
  async getFulfillmentOptions() {
    const have = await connected(slug(), "shipping");
    return Object.values(CARRIERS).filter((c) => have.includes(c.id)).flatMap((c) => c.options);
  }
  async validateFulfillmentData(_o: any, data: any) { return data; }
  async validateOption(data: any) { return !!carrierOf(data?.id); }
  async canCalculate() { return true; }
  async calculatePrice(optionData: any, _data: any, context: any) {
    const carrier = carrierOf(optionData?.id);
    const cfg = carrier && (await getConfig(slug(), carrier.id));
    if (!carrier || !cfg) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "This carrier isn't connected to this store.");
    const items: any[] = context?.items ?? [];
    const grams = items.reduce((n, i) => n + (Number(i.variant?.weight ?? i.variant_weight ?? 0) || 0) * Number(i.quantity ?? 1), 0) || 500;
    const a = context?.shipping_address ?? {};
    const parcel: Parcel = { grams, from_pin: cfg.origin_pincode || cfg.origin_postal || "", to_pin: a.postal_code || "", to_country: a.country_code || "in", cod: 0, value: Number(context?.item_total ?? 0) };
    if (!parcel.to_pin) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Enter a delivery postal code to see this rate.");
    const r = await carrier.rate(cfg, optionData.id, parcel);
    return { calculated_amount: r.amount, is_calculated_price_tax_inclusive: false };
  }
  async createFulfillment(data: any, items: any[], order: any) {
    const carrier = carrierOf(data?.id ?? order?.shipping_methods?.[0]?.shipping_option?.data?.id);
    const cfg = carrier && (await getConfig(slug(), carrier.id));
    if (!carrier?.book || !cfg) return { data: {}, labels: [] };
    const a = order?.shipping_address ?? {};
    const optionId = order?.shipping_methods?.[0]?.data?.id ?? data?.id ?? carrier.options[0].id;
    const b = await carrier.book(cfg, optionId, { id: String(order?.display_id ?? order?.id ?? ""), name: [a.first_name, a.last_name].filter(Boolean).join(" "), phone: a.phone || order?.email || "", address: [a.address_1, a.address_2].filter(Boolean).join(", "), city: a.city || "", state: a.province || "", pin: a.postal_code || "", country: a.country_code || "in",
      items: items.map((i) => i.title ?? "Item").join(", ").slice(0, 200), value: Number(order?.total ?? 0), cod: 0, grams: 500 });
    return { data: { awb: b.awb, tracking_url: b.tracking_url }, labels: b.awb ? [{ tracking_number: b.awb, tracking_url: b.tracking_url ?? "", label_url: b.label_url ?? "" }] : [] };
  }
  async cancelFulfillment() { return {}; }
  async createReturnFulfillment() { return { data: {}, labels: [] }; }
}
export default ModuleProvider(Modules.FULFILLMENT, { services: [Carriers as any] });
