# P10 Storefronts

Status: done · Decisions: 0011

## Tasks
- [x] `generation` module (from `backend/src/generation`), `storefronts` module (records, link to store/channel/key chosen by the user, draft with no store, versions, chat, inbox)
- [x] `web`: Storefronts list and create (existing store or new), Design with AI (chat, preview, history), Theme and content, Menu and pages, Inbox, Settings
- [x] Renderer rewired to the store's Store API with the storefront's publishable key: catalog, search, filters, collections, categories, product pages, regions and currency, cart, promotions, checkout with the store's payment providers, customer accounts as Medusa customers
- [x] Contact and newsletter through public backend endpoints
- [x] Link management from both sides: choose or change the store of a storefront (Storefront settings), connect or create storefronts from a store's Storefronts page; any number of stores and storefronts per user

## Done when
- [x] Brief to live storefront in under a minute; a full purchase with a customer account works; two storefronts on one store both work
