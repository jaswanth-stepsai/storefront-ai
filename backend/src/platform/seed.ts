// The starting state of a new store: what a fresh Medusa project needs before anything can be sold.
// Everything is created with Medusa's own workflows, inside the store's tenant context.
import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import {
  createApiKeysWorkflow, createRegionsWorkflow, createShippingOptionsWorkflow, createShippingProfilesWorkflow,
  createStockLocationsWorkflow, createTaxRegionsWorkflow, linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow, updateStoresWorkflow, createSalesChannelsWorkflow,
} from "@medusajs/medusa/core-flows";

export async function seedStore(scope: MedusaContainer, storeName: string) {
  const link = scope.resolve(ContainerRegistrationKeys.LINK);
  const fulfillment = scope.resolve(Modules.FULFILLMENT);
  const stores = scope.resolve(Modules.STORE);
  const channels = scope.resolve(Modules.SALES_CHANNEL);

  let [channel] = await channels.listSalesChannels({}, { take: 1 });
  if (!channel) {
    const { result } = await createSalesChannelsWorkflow(scope).run({ input: { salesChannelsData: [{ name: "Default Sales Channel" }] } });
    channel = result[0];
  }
  const [store] = await stores.listStores();
  await updateStoresWorkflow(scope).run({
    input: { selector: { id: store.id }, update: { name: storeName, supported_currencies: [{ currency_code: "usd", is_default: true }], default_sales_channel_id: channel.id } },
  });

  const { result: regions } = await createRegionsWorkflow(scope).run({
    input: { regions: [{ name: "United States", currency_code: "usd", countries: ["us"], payment_providers: ["pp_system_default"] }] },
  });
  await createTaxRegionsWorkflow(scope).run({ input: [{ country_code: "us", provider_id: "tp_system" }] });

  const { result: [loc] } = await createStockLocationsWorkflow(scope).run({
    input: { locations: [{ name: "Main warehouse", address: { city: "", country_code: "US", address_1: "" } }] },
  });
  await link.create({ [Modules.STOCK_LOCATION]: { stock_location_id: loc.id }, [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" } });

  let [profile] = await fulfillment.listShippingProfiles({ type: "default" });
  if (!profile) profile = (await createShippingProfilesWorkflow(scope).run({ input: { data: [{ name: "Default Shipping Profile", type: "default" }] } })).result[0];
  const set = await fulfillment.createFulfillmentSets({
    name: "Main warehouse delivery", type: "shipping",
    service_zones: [{ name: "United States", geo_zones: [{ country_code: "us", type: "country" }] }],
  });
  await link.create({ [Modules.STOCK_LOCATION]: { stock_location_id: loc.id }, [Modules.FULFILLMENT]: { fulfillment_set_id: set.id } });
  await createShippingOptionsWorkflow(scope).run({
    input: [{
      name: "Standard Shipping", price_type: "flat", provider_id: "manual_manual", service_zone_id: set.service_zones[0].id, shipping_profile_id: profile.id,
      type: { label: "Standard", description: "Delivered in 2-4 days.", code: "standard" },
      prices: [{ currency_code: "usd", amount: 5 }, { region_id: regions[0].id, amount: 5 }],
      rules: [{ attribute: "enabled_in_store", value: "true", operator: "eq" }, { attribute: "is_return", value: "false", operator: "eq" }],
    }],
  });
  await linkSalesChannelsToStockLocationWorkflow(scope).run({ input: { id: loc.id, add: [channel.id] } });

  const { result: [key] } = await createApiKeysWorkflow(scope).run({ input: { api_keys: [{ title: "Storefront", type: "publishable", created_by: "" }] } });
  await linkSalesChannelsToApiKeyWorkflow(scope).run({ input: { id: key.id, add: [channel.id] } });
  return { sales_channel_id: channel.id, publishable_key: key.token };
}
