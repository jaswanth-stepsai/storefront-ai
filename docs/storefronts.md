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
| Spec | the validated JSON design: theme, navigation, home sections, content pages, footer |
| Versions | every change is a version; any version can be restored (restoring adds a new version) |
| Chat history | the conversation that produced the design |
| Inbox | contact-form messages and newsletter signups |

## Generation
- A brief becomes a spec; a chat message becomes a changed spec. The model returns JSON that is validated and normalized (unknown sections dropped, bad colors replaced). The LLM never writes code that we run.
- Two calls run in parallel at creation: design and catalog ideas, and the content pages (About, Contact, FAQ, Shipping, Returns, Privacy, Terms). Missing pages get sensible defaults.
- Catalog ideas (collections, products with prices and options) are created in the store through its Admin API, only when the merchant wants sample content or asks for new products.
- Section types: hero, products, collections, features, image+text, testimonials, stats, banner, FAQ, text, newsletter, contact. Templates: minimal, bold, boutique. New section types and templates are added by extending the spec and the renderer together.
- Provider: any OpenAI-compatible API via `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_HEADERS`, `LLM_SESSION_HEADER`.

## Rendering
The renderer (in `web`) draws a spec and talks only to the store's Store API with the storefront's publishable key (Medusa's own Store API), with the storefront's publishable key:
- Catalog: products, collections, categories, search, filters, sort, pagination, product pages with options, prices in the shopper's region currency, stock hints, related products.
- Cart and checkout: cart, line items, promotion codes, addresses, shipping options and methods, payment sessions (whichever providers the store enabled), order completion and confirmation.
- Regions and currency: the shopper picks a region among the store's regions; prices and taxes follow Medusa's own calculation.
- Accounts: **shoppers are the store's own Medusa customers** (Medusa customer auth, addresses, order history, customer groups and group pricing all work as in Medusa).
- Content pages, announcement bar, navigation and footer from the spec; contact form and newsletter post to the backend.

## Editing surfaces in the console (per storefront)
Overview (links, status), **Design with AI** (chat + live preview + history), **Theme and content** (colors, fonts, template, section order and text by hand), **Menu and pages**, **Inbox**, **Settings** (rename, move to another store, domains, pause, delete).
