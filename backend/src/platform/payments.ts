import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { updateRegionsWorkflow } from "@medusajs/medusa/core-flows";
import { runWithTenant } from "../tenancy/context";

const LATER = "pp_system_default"; // Medusa's own "no payment taken" provider
const IDS: Record<string, string> = { stripe: "pp_stripe_stripe", razorpay: "pp_razorpay_razorpay" };

// Which payments each region offers after a provider is connected or removed. Connecting one the first time takes
// "pay later" away, so nobody orders without paying unless the merchant turns it back on in the region's settings.
export function nextProviders(have: string[], id: string, on: boolean) {
  const rest = have.filter((p) => p !== id && !(on && p === LATER));
  return on ? [...rest, id] : rest.length ? rest : [LATER];
}
export async function offerPayment(scope: MedusaContainer, slug: string, kind: string, on: boolean) {
  const id = IDS[kind];
  if (!id) return;
  await runWithTenant(slug, async () => {
    const { data: regions } = await scope.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "region", fields: ["id", "payment_providers.id"] });
    for (const r of regions) await updateRegionsWorkflow(scope).run({ input: { selector: { id: r.id }, update: { payment_providers: nextProviders((r.payment_providers ?? []).flatMap((p) => (p ? [p.id] : [])), id, on) } } });
  });
}

// A shopper can only start a payment the cart's region offers. Medusa 2.18 does not check this itself.
export async function onlyOfferedPayments(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  const want = (req.body as { provider_id?: string })?.provider_id;
  const { data: [pc] } = await req.scope.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "payment_collection", fields: ["id", "cart.region.payment_providers.id"], filters: { id: req.params.id } });
  const offered = (pc as any)?.cart?.region?.payment_providers as { id: string }[] | undefined;
  // a collection without a cart belongs to an order, which only Medusa's own rules apply to
  if (offered && !offered.some((p) => p?.id === want)) return res.status(400).json({ type: "invalid_data", message: "This way to pay isn't available." });
  next();
}
