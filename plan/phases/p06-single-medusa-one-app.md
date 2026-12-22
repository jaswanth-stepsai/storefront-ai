# P6 Single Medusa + one app

Status: dropped (superseded by decision 0013) · Started/done: 2026-12-22

## Goal
One Medusa for every store, one Next.js app for creating, designing and managing stores; real multi-page storefronts.

## Tasks
- [x] Decision 0005; remove the per-store orchestrator
- [x] Medusa: admin UI off, idempotent bootstrap, custom route to create/close a store
- [x] `platform/lib/admin.ts`: products, stock, collections, orders (ship/capture/cancel), promotions, uploads, all scoped by sales channel
- [x] Spec v2: nav, pages, footer columns, 12 section types; content pages written by the AI in parallel
- [x] Storefront: home, shop with filters/sort/pagination, collections, product page, search, cart + discounts, checkout, success, account (register/login/orders/profile), content pages, contact + newsletter
- [x] Dashboard sidebar: overview, design, products and stock, orders, customers, discounts, inbox, settings
- [x] Ownership checks between users (verified)
- [ ] Headed browser test with video (needs the user's OK)

## Done when
- [x] Clean `docker compose up`, three stores created in parallel, one Medusa process
- [ ] Browser run passes
