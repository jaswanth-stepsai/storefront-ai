# Backend API (platform routes)

The backend also serves **Medusa's own Admin API, Store API and auth routes, unchanged**, per store (see routing-and-auth.md). The routes below are ours and live under `/platform`.

Base: `https://api.<domain>` (local: `http://localhost:9000`). JSON. Merchant routes need `Authorization: Bearer <jwt>`. Errors are `{ "message": string, "friendly": boolean }`; the frontend shows `message` only when `friendly` is true.

## Auth and account
| Method | Path | |
|---|---|---|
| POST | `/platform/auth/signup`, `/platform/auth/login` | returns `{ token }` |
| GET | `/platform/me` | account, platform-staff flag |

## Stores
| Method | Path | |
|---|---|---|
| GET / POST | `/platform/stores` | list the user's stores (owned and shared); create (`name`) |
| GET / DELETE | `/platform/stores/:slug` | details with sales channels, publishable keys and storefronts; delete (owner) |
| POST | `/platform/stores/:slug/session` | store session token for the Medusa Admin screens |
| GET / POST / DELETE | `/platform/stores/:slug/members` | team: accounts with access, and their Medusa users in the store |

| GET | `/platform/stores/:slug/providers` | what this store has connected (Stripe); secrets masked |
| PUT / DELETE | `/platform/stores/:slug/providers/:kind` | connect or change (`payment`); owner only; empty secret keeps the saved one |

## Storefronts
| Method | Path | |
|---|---|---|
| GET / POST | `/platform/storefronts` | list (with the connected store); create from a brief (`store` and `sales_channel_id`, or `new_store`, or neither for a draft; `sample`) |
| GET / PATCH / DELETE | `/platform/storefronts/:slug` | details; rename, pause/resume, replace the design; delete (owner) |
| PUT / DELETE | `/platform/storefronts/:slug/link` | connect to a store, sales channel and publishable key (`store`, `sales_channel_id`; the publishable key is the one linked to that channel); disconnect |
| GET / POST | `/platform/storefronts/:slug/chat` | history; send a change request |
| GET / POST | `/platform/storefronts/:slug/versions` | list; restore (`id`) |
| GET | `/platform/storefronts/:slug/inbox` | contact messages, newsletter signups |

## Public (no login)
| Method | Path | |
|---|---|---|
| GET | `/public/storefronts/:slug` | spec and the store's public connection info (publishable key) |
| POST | `/public/storefronts/:slug/contact`, `/newsletter` | forms |

## Public art
| Method | Path | |
|---|---|---|
| GET | `/public/art?h=&t=` | placeholder product image |

## Platform staff
| Method | Path | |
|---|---|---|
| GET | `/platform/admin/stores` | all stores with owner, storefront count and size |

## Store traffic (Medusa's own routes)
Admin API (`/admin/*`), Store API (`/store/*`) and auth (`/auth/*`) are Medusa's, selected per store as described in routing-and-auth.md.
