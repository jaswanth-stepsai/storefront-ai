# Parity checklist

Rule: every row is delivered by the store's own Medusa (Admin or API), not by code of ours. A row is **verified** when a test on a freshly created store shows it works, and a second store is unaffected by it. Status is tracked in `plan/phases/p11-parity.md`.

Verification codes: **A** Admin walk-through on a new store · **S** Store API test · **C** per-store configuration changed in store 1, store 2 unchanged · **R** route list of a store equal to vanilla Medusa.

## Admin areas
| Area | What must work | Codes |
|---|---|---|
| Orders | list, filters, search, detail, timeline, notes; fulfill, ship, deliver, cancel fulfillment; capture, refund; cancel, complete, archive; returns (request, receive, cancel); claims; exchanges; order edits; transfer; export | A |
| Draft orders | create, edit items, customer, addresses, shipping, promotions; convert to order | A |
| Products | create/edit/delete/publish; options, variants, prices per currency and region, images, categories, collections, tags, types, SKU, barcode, weight/dimensions, origin, HS code, inventory settings, sales channels, metadata; import and export | A S |
| Collections, Categories, Tags, Types | full CRUD, nesting (categories), product assignment | A |
| Inventory | items, stock levels at several locations, reservations, availability, adjustments | A |
| Customers and groups | list, create, edit, addresses, groups, orders | A |
| Promotions and campaigns | codes and automatic; percentage, fixed, buy-X-get-Y; rules and conditions; usage limits; budgets; campaigns | A S |
| Price lists | sale and override lists, per-variant and per-currency prices, customer-group and rule conditions, dates | A S |
| Store settings | name, default currency, supported currencies, default region, sales channel, location | A C |
| Regions | create/edit, countries, currency, payment providers, tax settings | A C |
| Tax regions and rates | per country/province, default rates, overrides with rules, tax provider | A C |
| Currencies | supported list, defaults | A C |
| Sales channels | multiple channels per store; products and locations per channel; publishable-key linking | A C |
| Locations and shipping | stock locations, fulfillment sets (shipping, pickup), service zones, geo zones, shipping options (flat, calculated), prices per currency and region, rules, return options, shipping profiles, fulfillment providers per location | A C |
| Users and team | list, invite, roles/permissions, profile | A C |
| API keys | publishable and secret keys, revoke, sales-channel links | A C |
| Return reasons, refund reasons | CRUD | A C |
| Workflows | executions view | A |
| Translations / locales | whatever the pinned Medusa version ships | A |
| Notifications | provider-driven (feed, email) | A C |
| Profile and preferences | name, language, theme | A |

## Store API (what storefronts use)
| Area | Codes |
|---|---|
| Regions, currencies, countries | S |
| Products, variants, prices with tax, inventory availability, search, filters | S |
| Collections, categories | S |
| Cart: create, items, update, promotions, addresses, region change | S |
| Shipping options and methods; calculated shipping | S |
| Payment collections and sessions with each enabled provider | S C |
| Order completion, order lookup, guest orders | S |
| Customers: register, login, profile, addresses, order history | S |
| Returns from the storefront (if the store enables them) | S |

## Runtime and infrastructure modules
| Module / provider | Per-store configuration | Codes |
|---|---|---|
| Payment: system/manual, Stripe (and any provider the store adds) | keys per store | C |
| Fulfillment: manual, calculated-rate providers | per store | C |
| Tax: system provider | per store | C |
| Notification: local feed, SendGrid | per store | C |
| File: local, S3 | per-store prefix/bucket | C |
| Auth: email+password, Google, GitHub | per store | C |
| Analytics: local, PostHog | per store | C |
| Event bus, cache, locking, workflow engine | per store | A |
| Admin API access with secret keys for integrations | per store, via the store selector | A C |
| Webhooks and subscribers | per store | A |

## How we verify
1. **R:** the route list of a store (Admin API, Store API, auth) equals the vanilla Medusa of the same version (we add none and remove none).
2. **First-store test:** create a store, walk the default Medusa flows on it as a new Medusa user would; nothing is missing or different from `create-medusa-app`.
3. **Isolation test:** with two stores, change a region, a tax rate, a provider key, a user, an API key and a sales channel in store 1; assert store 2 is unchanged. Run this for every **C** row.
4. **Storefront test:** a full purchase on each storefront with each enabled payment provider (test mode), including a customer account order.
5. **Scale test:** create hundreds of stores, confirm memory stays flat and each serves its own data.
6. **Isolation under load:** two stores running purchases at the same time in one process do not affect each other (spike S0).
