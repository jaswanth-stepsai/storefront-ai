# Architecture

Two servers. One Next.js server (frontend) and one custom backend server. Nothing else runs per user, per store or per storefront.

```
                                   BROWSER
          merchants: one app for everything              shoppers: storefronts
                 │                                              │
┌────────────────▼──────────────────────────────────────────────▼──────────────────────┐
│ FRONTEND  ·  web  ·  one Next.js server                                                │
│  • Medusa Admin screens (all of them, same look: Medusa UI)                            │
│  • our screens: stores, storefronts, AI builder, team, providers, platform staff       │
│  • storefront renderer                                                                 │
│  No database. No secrets. No business logic. Only calls the backend.                   │
└────────────────┬──────────────────────────────────────────────────────────────────────┘
                 │ HTTPS (Medusa Admin API + Store API + our platform API)
┌────────────────▼──────────────────────────────────────────────────────────────────────┐
│ BACKEND  ·  one custom server built on the Medusa framework                            │
│                                                                                        │
│  ONE set of Medusa modules and workflows, made tenant-aware by our layer:              │
│   product · pricing · inventory · stock location · sales channel · cart · order ·      │
│   payment · fulfillment · tax · promotion · customer · region · currency · store ·     │
│   api key · auth · user · notification · file · events · workflow engine               │
│                                                                                        │
│  OUR TENANCY LAYER                                                                     │
│   tenant resolver   which store is this request for (store selector + token)           │
│   data routing      the database connection is pointed at that store's own schema      │
│   routing providers payment, fulfillment, tax, notification, file, auth providers      │
│                     are looked up per store at call time from that store's settings    │
│   tenant context    events, jobs, workflows and locks carry the store they belong to   │
│                                                                                        │
│  OUR MODULES   tenancy (accounts, stores, team, settings) · storefront (specs, versions, │
│                chat, inbox) · generation (AI engine, any OpenAI-compatible LLM)        │
│  ROUTES        Medusa's own Admin API, Store API, auth (unchanged) + /platform API     │
└────────────────┬──────────────────────────────────────────────────────────────────────┘
                 │ SQL (connection routed per request)
        ┌────────▼───────────────────────────────────────────────┐
        │ Postgres                                               │
        │  schema platform   accounts, stores, storefronts …     │
        │  schema store_<a>  a complete Medusa database          │
        │  schema store_<b>  a complete Medusa database  × N     │
        └────────────────────────────────────────────────────────┘
        File storage: per-store prefix · LLM API · Stripe · carriers · email (per-store credentials)
```

## What "single Medusa behavior" means here
- The backend is one process with one set of Medusa modules. It is not a Medusa server per store and not a set of modules per store.
- Every request is resolved to a store. From that moment, everything the request touches (each module's queries, workflows, events, providers, files) works on that store's own data and configuration, exactly as a single Medusa instance does on its one database.
- The Admin API and Store API are Medusa's own routes with Medusa's own contracts. That is why Medusa's real admin screens work against the backend unchanged, for any store.
- Each store has its own regions, currencies, tax, payment and shipping providers and keys, users, API keys, sales channels and data. Changing one store never affects another (R2).

## Frontend
See `frontend.md`. One Next.js server: our shell with the two sidebars, Medusa's Admin screens inside it, and our own screens beside them.

## Backend
See `multi-tenancy.md` (how one set of modules serves many stores), `routing-and-auth.md` (store selection, accounts, sign-in), `backend-api.md`, `storefronts.md`.

## Request flows
**Merchant manages a store.** Frontend sends the Admin API call with the store selector and the store session token → backend resolves the store, routes the data connection to its schema, runs Medusa's own route and workflows → response is exactly what Medusa returns.

**Shopper buys.** Storefront calls the Store API with the publishable key (which identifies the store) → Medusa's cart, shipping, tax, payment and order workflows run on that store's data with that store's providers → confirmation email goes through that store's notification provider.

**Merchant designs with AI.** Frontend → `/platform/storefronts` → generation module → LLM → validated spec saved as a version. Catalog suggestions are created through Medusa's own workflows in the linked store.

**Create a store.** Frontend → `/platform/stores` → tenancy: create the store's schema from a migrated template, seed Medusa's starting data with Medusa's workflows, create the owner's admin user in it → ready in seconds.

## Data
| Data | Lives in |
|---|---|
| Accounts, store registry, team, per-store settings, storefront specs, versions, chat, contact messages, newsletter signups | schema `platform` |
| Everything commerce, plus the store's users, API keys, auth identities | that store's schema |
| Files | per-store prefix |

## Technology
Next.js + React + Medusa UI (frontend). Medusa v2 framework, modules and workflows with our tenancy layer, TypeScript (backend). Postgres. Docker Compose locally. Any OpenAI-compatible LLM API.
