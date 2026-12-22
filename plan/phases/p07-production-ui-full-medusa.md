# P7 Production UI + full Medusa coverage

Status: dropped (superseded by decision 0013) · Started: 2026-12-22

## Goal
Productionized shell (no landing page, two sidebars, stores vs storefronts) and Medusa feature coverage in the store area.

## Tasks
- [ ] Schema: stores vs storefronts, owned ids, members, admin flag
- [ ] Medusa: providers by env (Stripe, notification, file), multi-region bootstrap with taxes, order.placed notification, richer store provisioning (locations, profile, reasons)
- [ ] Guard + scoped proxy `/api/stores/[store]/m/...`
- [ ] Shell: root redirect, collapsible parent sidebar, child sidebars
- [ ] Stores: list/create; Overview; Orders (+draft orders, fulfillments, returns, refunds); Products (full editor); Inventory + reservations; Catalog (collections, categories, tags, types); Customers + groups; Promotions + campaigns; Price lists; Locations and shipping; Payments and regions; Taxes; Team and API keys; Settings (reasons, notifications)
- [ ] Platform (admins): regions, tax regions/rates, currencies, providers
- [ ] Storefronts: list/create linked to a store; Overview, Design, Theme, Navigation/Pages, Inbox, Settings
- [ ] Storefront: region/currency switch, payment provider choice incl. Stripe Elements path, tax display
- [ ] Verify on clean docker stack; docs

## Done when
- [ ] A merchant can run a store end to end from the dashboard without touching Medusa directly
