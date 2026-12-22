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
    const inst = new Stripe(this.cradle_, { apiKey: cfg.api_key, webhookSecret: cfg.webhook_secret || undefined, capture: cfg.capture === "when the order is placed" });
    made.set(slug, { sig, inst });
    return inst;
  }
}
forward(StripeRouter, ["initiatePayment", "authorizePayment", "cancelPayment", "capturePayment", "deletePayment", "refundPayment", "retrievePayment", "updatePayment", "getPaymentStatus", "getWebhookActionAndData", "createAccountHolder", "updateAccountHolder", "deleteAccountHolder", "listPaymentMethods", "savePaymentMethod", "deletePaymentMethod"], (s) => s.forStore());

export default ModuleProvider(Modules.PAYMENT, { services: [StripeRouter as any] });
