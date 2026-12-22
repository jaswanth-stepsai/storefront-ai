# Multi-tenancy: one set of Medusa modules, many stores

Goal: the backend behaves, for each store, exactly like a single Medusa instance running on that store's own database. This is what is built (`backend/src/tenancy`).

## 1. Store resolution (`http-hook.ts`)
Wraps the Node HTTP server's `request` event, before Medusa sees the request:
- Every call to `/admin`, `/store` or `/auth` must send `x-store: <slug>`. Missing, malformed or unknown store → 404.
- A bearer token that carries a `store` claim must match the header, or 401. Store tokens are issued with the claim (`/platform/stores/:slug/session`).
- The rest of the request runs inside an `AsyncLocalStorage` context holding the store. Events of the request stream (body parsing) are re-bound to it so the context survives.
- Store API calls: the publishable key is checked by Medusa against the **selected store's** own key table, so another store's key is rejected.
- `/platform/*`, `/public/*` and `/health` run with no store.

CORS is answered at the same place (`platform/cors.ts`) for every route, so browser preflight requests never reach authentication. Origins are `*` unless `PLATFORM_CORS` lists them.

## 2. Data routing (`pg-hook.ts`, `clone.ts`)
- Each store has its own Postgres schema `store_<slug>` with a complete Medusa database and its own role `st_<slug>` (no login, rights only on that schema). The migrated **template** is the `public` schema, so Medusa's queries stay unqualified and the per-connection path decides where they go.
- A patch on knex's connection checkout runs, when the store of the connection changes: `RESET ROLE; SET search_path TO "store_x"; SET ROLE "st_x"`. Every module, workflow, subscriber and job uses that connection layer, so all of them follow the request's store.
- Enforced by the database: the store role cannot read another store, nor the template. With no store in context (after boot) the connection runs as `st_none`, which can read nothing, so code that forgets the context fails.
- Creating a store (`createStoreSchema`): in one transaction, copy the template's enums, sequences, tables (with indexes and constraints), rows and foreign keys into a new schema, create the role and grant it the schema. About one second.

## 3. Starting state
New stores get what a fresh Medusa has (default sales channel, default shipping profile, a default publishable key come from the template) plus, through Medusa's own workflows: store name, USD, a United States region with tax region, a stock location, a delivery option, a publishable key tied to the sales channel, and the owner as the first Medusa user. Everything else is done in the store's Admin.

## 4. What carries the store
| Thing | How |
|---|---|
| Requests, workflows, subscribers started by a request | async context |
| Tokens | `store` claim checked against `x-store` |
| Our own tables (accounts, stores, storefronts …) | schema `platform`, separate pool the hook never touches |
| Files | per-store prefix (planned) |

## 5. Providers
Only payments is a per-store setting, because the money must reach the merchant's own account. Storage and email are provided by the platform.
- Payments: Medusa's own Stripe provider runs unchanged, registered once as a routing provider that builds the real one for the asking store from the key that store saved (Settings, Payment providers; encrypted at rest, never sent back, last four characters shown). The same provider id (`pp_stripe_stripe`) is turned on per region in each store's Admin. A store with no key is told card payments aren't set up. Webhooks use `/hooks/payment/stripe_stripe?store=<slug>`.
- Files: one platform bucket (`S3_*` in the backend environment), a folder per store. Without a bucket (local demo) each store has its own folder on the server. Merchants see no option.
- Email: sent by the platform (`SENDGRID_*`). Nothing sends order emails yet (Medusa sends none without subscribers); without the settings it only logs.
Proof: `backend/tests/providers.mjs`.

## 6. Background work
`src/tenancy/jobs.ts` `forEachStore` runs a job once per active store inside that store's context. Events use Medusa's local event bus, which runs listeners in the request's store context. A Redis event bus is not enabled (backlog); it needs the store carried in each queued event.

## 7. Not built yet
- Shipping carriers (Shippo, ShipStation): Medusa v2 has no official carrier provider; stores use manual fulfillment. A carrier provider would be written against a real account and routed per store like payments.
- Order emails (needs subscribers for order placed and similar events).
- Migrating existing stores after a Medusa upgrade.

## 8. Proof
`backend/tests/isolation.mjs` (separate regions, concurrent writes, cross-store token and key rejection, concurrent purchases, database-level denial), `backend/tests/providers.mjs`, `backend/tests/parity.mjs` (a new store answers every Medusa Admin list route).
