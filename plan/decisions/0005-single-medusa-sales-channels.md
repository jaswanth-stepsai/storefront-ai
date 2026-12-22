# One Medusa for all stores (sales channels); one Next.js app for everything

Status: superseded by 0008 · Date: 2026-12-22 · Supersedes: 0001

## Context
The user wants a single Medusa serving every store, and a single UI where merchants create stores, design them with AI and manage stock, orders and payments (no separate Medusa Admin per store). Medusa reads one database per process, so "one Medusa, one DB per store" is not possible.

## Decision
- One Medusa process and one database. Each store = a sales channel + stock location + shipping options + publishable key, created by one custom Medusa route (`POST /admin/platform/stores`). Medusa's own admin UI is disabled.
- The platform (Next.js) is the only UI. Its server calls the Medusa admin API with one platform admin account and always scopes by the store's sales channel; ownership is checked per request.
- Objects Medusa does not scope by channel (collections, promotions) are tracked per store in the platform DB.
- Storefront customer accounts live in the platform DB, per store (Medusa auth identities are unique per email across the whole instance).
- Isolation is logical, not physical. If a large merchant needs hard isolation later, give it a dedicated Medusa (the previous one-process-per-store orchestrator did this).

## Consequences
~420 MB total for any number of stores; creating a store takes milliseconds in Medusa (the AI design is the slow part, ~25-40 s). A bug in our scoping could leak across stores, so every admin call goes through `platform/lib/admin.ts` with the store ids.
