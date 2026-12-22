# Stock Medusa runtime now; custom tenancy module next

Status: superseded by 0008 · Date: 2026-12-22 · Builds on: 0005, 0006

## Context
We run the standard Medusa server with a few extensions (custom store route, bootstrap, order subscriber, env-driven providers). Some things are instance-wide in Medusa: payment/fulfillment/tax providers, regions (a country belongs to one region), the Store entity and its currencies, and the auth, user and rbac modules (a login is unique per email across all stores).

## Decision
- Now: stock runtime; per-store scoping is enforced in the platform backend (`lib/guard.ts`); instance-wide settings are managed by platform admins; merchants and shoppers live in the platform DB.
- Next phase: one custom Medusa module ("tenancy") holding per-store settings and enforcing them inside Medusa: per-store payment keys via a routing payment provider, per-store carrier credentials via a routing fulfillment provider, a tax provider that picks rates by store, store-to-region links checked by the Store API, a "merchant" login type whose token carries store ids and a per-store "shopper" login (with rbac for roles), and store checks in admin middleware.
- Not possible in one process: a database per store, and replacing the one-country-one-region rule without replacing the region module.
