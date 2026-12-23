# Storefronts

A **storefront** is a customer-facing site. It is separate from a **store**: a store is the Medusa behind it. One store can have several storefronts (for example a main site, a wholesale site, a landing page for a campaign).

## Linking storefronts and stores
The user decides which storefront connects to which store.
- A storefront connects to **one store**, one of that store's **sales channels**, and one of that store's **publishable API keys** (the key already limits the Store API to the sales channel). A store can have **any number of storefronts** (for example a main site, a wholesale site, a campaign landing page).
- **At creation:** "Connect to an existing store" (pick from your stores, then the sales channel) or "Create a new store for it". "Decide later" creates a draft storefront with a design and no store; the preview uses sample data until a store is connected.
- **Later:** a storefront's Settings has "Connected store" to change the store, sales channel or key, or disconnect it. A store's Storefronts page lists its storefronts and can connect an existing one or create a new one. Reconnecting re-checks that the user has access to the target store and updates the storefront's connection only; nothing in either store's data is touched.
- A user can create stores and storefronts in any order and in any number; nothing requires a storefront to exist for a store, or a store for a storefront.
- A storefront connects to one store at a time. Selling from several stores on one site is done with several sales channels inside one store.

## What the backend keeps
| Item | Notes |
|---|---|
| Storefront record | name, slug, brief, store, sales channel, publishable key, domain(s), status |
| Spec | the validated JSON design: theme tokens, layout choices, micro styles, brand, navigation, sections, pages, footer, fixed words |
| Versions | every change is a version; any version can be restored (restoring adds a new version) |
| Chat history | the conversation that produced the design |
| Inbox | contact-form messages and newsletter signups |

## Generation
- A brief becomes a spec; a chat message becomes a changed spec. The model returns JSON that is validated and normalized (unknown sections dropped, bad colors replaced). The LLM never writes code that we run.
- Two calls run in parallel at creation: design and catalog ideas, and the content pages (About, Contact, FAQ, Shipping, Returns, Privacy, Terms). Missing pages get sensible defaults.
- Catalog ideas (collections, products with prices and options) are created in the store through its Admin API, only when the merchant wants sample content or asks for new products.
- The brief picks a few fitting templates; the model chooses one and writes the words. The template decides the style and the home page layouts; the rest is drawn from the catalog, so two stores rarely match. The merchant can also choose the template, style, tone of voice and language, or start without AI.
- One part at a time: `POST /platform/storefronts/:slug/write` with `{section, request}` changes a section, `{request}` adds one, `{kind: "page", request}` writes a page.
- Section types, layouts, styles, templates, color sets, font pairs and options are listed in `backend/src/generation/catalog.ts`; each has at least 10 layouts. A new layout is one catalog entry plus its CSS in `web/app/s/[slug]/styles/` and a drawing in `web/components/console/builder/thumbs.tsx`; `tests/design.test.ts` fails when the CSS is missing.
- Layouts on request (decision 0018): `POST /platform/storefronts/:slug/layout` with `{section or part, talk, from, outline}` is one round and returns an id to preview at `/s/<preview>~<id>`; `POST /platform/layouts` with `{id, name, replace?, use?}` saves it; `GET /platform/layouts` lists the account's own.
- Provider: any OpenAI-compatible API via `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_HEADERS`, `LLM_SESSION_HEADER`.

## Rendering
The renderer (in `web`) draws a spec and talks only to the store's Store API with the storefront's publishable key (Medusa's own Store API), with the storefront's publishable key:
- Catalog: products, collections, categories, search, filters, sort, pagination, product pages with options, prices in the shopper's region currency, stock hints, related products.
- Cart and checkout: cart, line items, promotion codes, addresses, shipping options and methods, payment sessions (whichever providers the store enabled), order completion and confirmation.
- Regions and currency: the shopper picks a region among the store's regions; prices and taxes follow Medusa's own calculation.
- Accounts: **shoppers are the store's own Medusa customers** (Medusa customer auth, addresses, order history, customer groups and group pricing all work as in Medusa).
- Content pages, announcement bar, navigation and footer from the spec; contact form and newsletter post to the backend.

## Editing surfaces in the console (per storefront)
Overview, **Design** (the builder), **Inbox**, **Settings**. The builder is full screen:
- **Top bar:** Back, Design or Content, page, Edit or Try it, undo, redo, View live, Drafts and history, Discard, Publish.
- **Preview:** Desktop, Tablet, Phone or any width in pixels; zoom out, 100%, zoom in, Fit.
- **Design:** layers and Ask AI on the left, preview in the middle, properties on the right (site styles, or the clicked section or component: words, layout, style). Both panels resize.
- **Create a layout** (in a section's or component's Layout tab) opens a full-screen page: conversation on the left, the real page on the right, every version one click away, then "Save and use" or "Save only".
- **Content:** same three panels as Design. Left: pages, store pages, parts on every page, reach and visitors. Right: the words for whatever is chosen, or clicked on the page. The open section stays open when switching between Design and Content.
- **Pictures:** any section, component or the whole site can have a background picture with a shade, size, focus and fixed scrolling.
- **Sections** can show on computers or phones only and appear with movement. Types include slideshow, video, countdown, map and divider.
- Below 1024px the panels become tabs at the bottom of the screen.

Tracking loads only on the live site and, with the cookie notice on, only after the shopper accepts.

Changes stay in a draft until published (decision 0016).

## Checks
`node -r ts-node/register tests/design.test.ts` (in `backend/`), `node --experimental-strip-types lib/style.test.ts` (in `web/`), and with the stack up `node backend/tests/design-e2e.mjs` and `node backend/tests/layouts.mjs` (add `--ai` to include real generation).
