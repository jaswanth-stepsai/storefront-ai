# Status

Updated: 2026-12-23

**Architecture (decisions 0013, 0014):** two servers. `web` (Next.js, frontend only) and `backend` (one Medusa app with a tenancy layer serving every store like a single Medusa instance: one schema and one database role per store).
**Built and running (`docker compose up`):**
- Tenancy layer; spike S0 passed (tests/isolation.mjs: separate regions, concurrent writes, cross-store token and key rejection, concurrent purchases, database-level denial).
- Accounts, stores (about 1 second to create), team, per-store session for the Admin.
- Storefronts: create with AI or sample, link to any store (or draft), change the link, versions, chat edit, inbox, public endpoint.
- Frontend: two-sidebar console (Medusa UI), Medusa's Admin screens (served by `web` under `/app`, shown inside the console), storefront renderer on the store's Store API, shopper accounts as Medusa customers.
**Also built:** Medusa's dashboard copied into `web/admin` and run natively in Next.js (no iframe); per-store provider keys, platform-provided storage and email (S5); provider list on its own Configuration screen in the main sidebar (Stripe and Razorpay for payments; Delhivery and FedEx live rates for shipping; more listed as coming soon); storefront Razorpay popup checkout and live carrier rates; `forEachStore` for jobs; parity test of Admin list routes. Razorpay and Delhivery tests pass against local fakes (`tests/razorpay.mjs`); real provider accounts have not been tested.
**Not done (see plan/gaps.md and backlog):** remaining carrier and payment adapters, FedEx booking labels, real-account checks, Redis event bus, full P11 row-by-row checklist.
**Design engine (decision 0015):** layout catalog, tokens, micro styles, contrast guard, CMS and visual builder; passes tests/design-e2e.mjs. Drafts and publishing with a full-screen builder and content manager (decision 0016). One browser pass done on 2026-12-23; not every layout variant has been looked at.
**Bigger catalog (decision 0017):** templates per kind of business, 32 section types, options per component and section, AI for one section or page. Passes design.test.ts and design-e2e.mjs with AI; the new layouts have not been looked at in a browser.
**Layouts on request (decision 0018):** a page where the merchant talks a layout through with a live preview, then saves it for all of their storefronts. Passes tests/layouts.mjs with AI; not looked at in a browser yet.
**Safety and shop (2026-12-23):** rate limits on sign-in and AI, refusal to start with weak secrets on a public address, edit conflicts, pictures in a bucket; Stripe card checkout; region and currency choice; shops with any number of products; stock for AI-made products; sitemap and robots; per-store Medusa updates; CI. Stripe was tested against a stand-in, not a real account, and the new checkout has not been looked at in a browser.
**Contract:** `docs/requirements.md`.
