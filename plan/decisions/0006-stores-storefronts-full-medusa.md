# Stores and storefronts are separate; full Medusa feature coverage in one UI

Status: superseded by 0008 · Date: 2026-12-22 · Builds on: 0005

## Decision
- **Stores** (commerce backend, a Medusa sales channel) and **storefronts** (AI-generated sites) are separate objects; a storefront is linked to one store, a store can have several storefronts.
- UI: no landing page. `/` redirects to `/stores` when logged in, else `/login`. Two sidebars: a collapsible parent rail (Stores, Storefronts, Platform for admins, Account) and a child sidebar for the open store or storefront.
- **Store area mirrors Medusa Admin** (orders incl. fulfillments/returns/refunds/draft orders, products with variants/options/prices per currency/categories/collections/tags/types, inventory across several locations + reservations, locations with fulfillment sets/service zones/shipping options, shipping profiles, customers + groups, promotions + campaigns, price lists, payments + providers, regions/currencies/taxes, API keys, reasons, team).
- **Scoping:** Medusa objects that are not channel-scoped (collections, categories, tags, types, customers, groups, promotions, campaigns, price lists, locations, shipping profiles/options, reasons, API keys) are tracked per store in the platform DB (`owned`). All calls go through one guard (`/api/stores/[store]/m/...`) that injects list filters and rejects any id in a request that the store does not own or has not just been shown.
- **Truly global in Medusa** (a country can be in one region only; one Store entity; payment/fulfillment/notification/file providers are boot-time config): managed by platform admins under "Platform". Stores choose among them (enabled regions, currencies, payment providers) and set their own prices, shipping zones and rates.
- Providers that need keys (Stripe, SendGrid, S3) are wired in code and activate when env keys exist; without keys they show as "needs configuration".
- Secret API keys are not offered: in a shared Medusa they would give access to every store.

## Consequences
Per-store region/tax/currency configuration is not possible in one Medusa (decision 0005 trade-off). A merchant needing their own would get a dedicated Medusa (backlog).
