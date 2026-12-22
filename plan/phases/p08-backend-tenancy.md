# P8 Backend and tenancy layer

Status: done · Decisions: 0013, 0010 · Design: docs/multi-tenancy.md

## Goal
One backend, one set of Medusa modules, many stores; each store behaves like its own Medusa.

## Tasks
- [x] **Spike S0 first:** tenant-aware connection layer (per-store role + search_path), two stores in one process: different regions, tax and provider keys; concurrent cart-to-order flows; events, jobs and workflows land in the right store; code with no tenant context reads nothing
- [x] Layout: `web/`, `backend/`; compose with postgres, backend, web
- [x] Backend skeleton, config, `platform` schema and migrations, error format (`message`, `friendly`)
- [x] Accounts (signup, login, token, staff flag), stores registry, team
- [x] Tenant resolver (selector header or hostname, publishable key, token store claim) and tenant context
- [x] Routing providers: payment (Stripe, Razorpay), fulfillment (carriers: Delhivery, FedEx), notification (platform email), file (platform bucket/folder per store) (S5; tax and auth providers follow Medusa defaults per store)
- [ ] Tenant-aware events, jobs, locks, files (events run in the request context with the local event bus; Redis bus, jobs and files are open)
- [x] Create store: clone `store_template` schema, role, seed with Medusa workflows, owner admin user
- [x] Per-store session token endpoint

## Done when
- [x] `docker compose up`, sign up, create two stores; each answers Medusa's own Admin and Store APIs with its own admin user and data, and a token for one is rejected by the other
