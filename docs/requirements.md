# Requirements

This is the contract. Anything that contradicts it is a bug in the work, not in the contract. To change it, write a new decision in `plan/decisions/` first.

## The product
Many people sign up. Each can create **as many stores and storefronts as they want**, manage all of them from **one web app**, and design storefronts by chatting with AI. Commerce is **Medusa**. We build the layer that runs Medusa for every store, plus the AI storefront builder.

## Requirements

**R1. A store is a complete Medusa.** Create a store and you get exactly what you would get by running your own Medusa v2 app: the same Admin, the same Admin API, the same Store API, the same modules and workflows, the same configuration options. Nothing is removed, hidden, renamed or simulated. If Medusa can do it for one instance, it works the same for every store.

**R2. Everything is per store.** Each store has its own database, regions, currencies, tax regions and rates, payment providers and keys, fulfillment and shipping setup, notification and file providers, users and team, API keys (publishable and secret), sales channels, stock locations, products, orders, customers, promotions, price lists and settings. No Medusa setting is shared between stores, so no store is ever restricted by another store or by "the platform".

**R3. Many stores, many storefronts, linked by the user.** A user can create any number of stores and any number of storefronts. The user chooses which store each storefront connects to, at creation and later: a storefront connects to one store (and one of its sales channels and publishable keys); a store can have many storefronts. A storefront can also be a draft with no store yet. Links can be changed at any time from the Stores page or the Storefronts page. Stores and storefronts are listed, created, switched between, duplicated, paused and deleted from the app.

**R4. One web app.** One Next.js app, one login, two sidebars (a collapsible parent rail: Stores, Storefronts, Platform, Account; and a child sidebar for the thing that is open). No landing page: `/` goes to the app when signed in, to login when not.

**R5. Store management uses Medusa's Admin screens.** All of Medusa's Admin screens are in our Next.js app (same version as the backend's Medusa), calling the backend for the open store. We do not re-draw or trim them. Our own screens are only the ones Medusa has no concept of: stores, storefronts, the AI builder, providers, team and platform staff tools.

**R6. Two servers.** One Next.js server (frontend: no database, no secrets, no API routes, no business logic) and one custom backend. The backend is one application on one set of Medusa modules and workflows, made tenant-aware by our layer, handling many users, stores and storefronts. For each store it behaves exactly like a single Medusa instance. There is no Medusa instance per user or store, and no module set per store.

**R7. AI builds storefronts.** A brief becomes a validated storefront design (never code that we execute). Changes are made by chat. Every change is a saved version that can be restored. The LLM is any OpenAI-compatible API chosen by environment variables (today: OpenCode Go, `deepseek-v4.1-flash`).

**R8. As many stores as the hardware allows.** A store costs a schema, a role and files, not a process or memory. Capacity grows by shards (more databases) and more copies of the same backend, with no change to stores.

**R9. Runs locally in Docker for demos.** `docker compose up` starts everything. Production hardening comes later, but nothing in the design blocks it.

## Rules that keep us on plan

1. **Do not fork Medusa's behavior.** A store runs Medusa's own modules and workflows with configuration and seed data. Custom commerce logic goes in separate, clearly named modules, and only when a requirement needs it. No route, module or workflow of Medusa is removed or changed.
2. **No shared commerce state.** Anything that would put two stores' Medusa data in one database, one process config, one set of keys or one admin account breaks R1 and R2.
3. **Wording.** Docs, UI copy and code comments describe what a store *can do*. Do not write "limited to", "global" or "not possible per store" about store capabilities. If something is unproven, record it as a spike in `plan/gaps.md` with an owner and a fallback; it is a task, not a limit.
4. **Frontend stays thin.** If a change adds a database call, a secret or a decision to the Next.js app, it belongs in the backend.
5. **Parity is tested.** `parity-checklist.md` lists every Medusa feature area. A phase that touches stores is not done until the relevant rows are verified.
6. **Plan first.** Contradicting work starts with a new decision file, not with code.
