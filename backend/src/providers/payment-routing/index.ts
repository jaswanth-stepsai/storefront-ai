import { AbstractPaymentProvider, ModuleProvider, Modules } from "@medusajs/framework/utils";
import stripeModule from "@medusajs/payment-stripe";
import { forward, notSetUp, storeConfig } from "../route";

// Medusa's own Stripe provider, built for the store that is asking from the keys that store saved.
const Stripe: any = (stripeModule as any).services.find((s: any) => s.identifier === "stripe");
const made = new Map<string, { sig: string; inst: any }>();

abstract class StripeRouter extends AbstractPaymentProvider<Record<string, unknown>> {
  static identifier = "stripe";
  static validateOptions() {}
  constructor(protected cradle_: Record<string, unknown>, options: Record<string, unknown>) { super(cradle_, options); }
  async forStore() {
    const { slug, cfg } = await storeConfig("stripe", "Stripe");
    if (!cfg?.api_key) throw notSetUp("Stripe");
    const sig = JSON.stringify(cfg), hit = made.get(slug);
    if (hit?.sig === sig) return hit.inst;
    const inst = new Stripe(this.cradle_, { apiKey: cfg.api_key, webhookSecret: cfg.webhook_secret || undefined, capture: cfg.capture === "when the order is placed", automaticPaymentMethods: true });
    // tests point this at a local stand-in for Stripe
    if (process.env.STRIPE_API_BASE) { const u = new URL(process.env.STRIPE_API_BASE); for (const [k, v] of [["host", u.hostname], ["port", u.port], ["protocol", u.protocol.replace(":", "")]]) inst.stripe_._setApiField(k, v); }
    made.set(slug, { sig, inst });
    return inst;
  }
}
// the storefront needs the store's publishable key to show the card form
for (const name of ["initiatePayment", "updatePayment"]) (StripeRouter.prototype as any)[name] = async function (this: StripeRouter, input: unknown) {
  const { cfg } = await storeConfig("stripe", "Stripe");
  if (!cfg?.publishable_key) throw notSetUp("Stripe");
  const r = await (await this.forStore())[name](input);
  return { ...r, data: { ...r.data, publishable_key: cfg.publishable_key } };
};
forward(StripeRouter, ["authorizePayment", "cancelPayment", "capturePayment", "deletePayment", "refundPayment", "retrievePayment", "getPaymentStatus", "getWebhookActionAndData", "createAccountHolder", "updateAccountHolder", "deleteAccountHolder", "listPaymentMethods", "savePaymentMethod", "deletePaymentMethod"], (s) => s.forStore());

export default ModuleProvider(Modules.PAYMENT, { services: [StripeRouter as any] });
