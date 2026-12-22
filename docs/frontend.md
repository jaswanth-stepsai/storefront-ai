# Frontend (web)

One Next.js server. It is only a frontend: no database, no secrets, no API routes, no business logic. Every action is a call to the backend.

## What is in it
1. **Medusa Admin screens, all of them.** Orders (with draft orders, returns, claims, exchanges, order edits, refunds), products (with collections, categories, tags, types, import and export), inventory and reservations, customers and groups, promotions and campaigns, price lists, and every settings page (store, users and team, regions, currencies, tax regions and rates, return and refund reasons, sales channels, locations and shipping, shipping profiles, API keys, workflows, translations, profile). They are Medusa's own Admin app code, so look, behavior and options match Medusa and follow its version. The list is in `parity-checklist.md`.
2. **Our screens**, for what Medusa has no concept of:
   - **Stores:** list, create, switch, duplicate, delete; per-store status and size; **Providers** (payments, shipping carriers, notifications, files, sign-in providers, with keys written but never shown); **Team** (accounts with access).
   - **Storefronts:** list, create (existing store, new store, or draft), **Connected store** (choose or change the store, sales channel and key), Design with AI (chat, live preview, history), Theme and content, Menu and pages, Inbox, Settings.
   - **Platform** (staff only): all stores, capacity, support actions.
   - **Account.**
3. **Storefront renderer** (`/s/<slug>`, per-hostname): draws a storefront spec and calls the store's Store API.

## Shell
No landing page: `/` goes to Stores when signed in, to login otherwise. Two sidebars: a collapsible **parent rail** (Stores, Storefronts, Platform for staff, Account) and a **child sidebar** for what is open. Inside a store the child area is Medusa's own sidebar (Orders, Products, Inventory, Customers, Promotions, Price lists, Settings …) with our items added (Storefronts of this store, Providers, Team). Styling uses Medusa UI so ours and Medusa's screens look like one product.

## How Medusa's screens run inside it
Medusa's Admin app is built once (`backend/scripts/build-admin.sh`, part of the Docker build) and served by this app as static files under `/app`. The console page `/stores/<slug>/admin/<screen>` opens a store session (`POST /platform/stores/<slug>/session`), keeps the store and token in `sessionStorage` (per browser tab, so two stores can be open in two tabs), and shows `/app/<screen>` full height next to the console's sidebars. A small script (`public/app-runtime.js`) runs inside the Admin app and sends each Admin call to the backend with `x-store` and the session token, so Medusa's own screens work for the open store unchanged and without a store login. The backend address comes from `runtime-config.js`, written at start.
Medusa's own sidebar is visible inside the frame. Moving Medusa's screens into the Next.js app as components (instead of the frame) is possible later; the Admin package is not published as a library, so that needs a vendored copy.

## Talking to the backend
`NEXT_PUBLIC_API_URL` is the only backend setting. Account token and store session tokens are kept in the browser and sent as bearer tokens. Errors from our API carry `message` and `friendly`; the UI shows `message` only when `friendly` is true. UI copy follows the workspace rules: short, plain, no raw backend errors.
