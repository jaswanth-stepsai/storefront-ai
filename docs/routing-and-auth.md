# Routing, accounts and sign-in

## Two kinds of identity
1. **Account** (platform level): a person who signs up in our app. Lives in schema `platform`. Owns stores and storefronts and can be a team member of others.
2. **Store user** (store level): a Medusa user inside one store, exactly as Medusa has: in that store's `user` table with its own auth identity. This is what Medusa's Admin screens sign in as. Team members, roles and invites inside a store are Medusa's own.

## Sign-in
- **Account sign-in:** `POST /platform/auth/login` returns an account token (platform schema).
- **Open a store ("single sign-on"):** `POST /platform/stores/:slug/session`. The backend checks the account belongs to the store, finds or creates that person's Medusa user in the store, and returns a **store session token**: a normal Medusa user token plus the store it was issued for. The frontend uses it for all Medusa Admin API calls to that store. No store credentials are ever shown or typed.
- Medusa's own login route also works inside a store (a store user with email and password), because it is Medusa's route running on that store's data.

## Selecting the store on each call
| Caller | Store comes from |
|---|---|
| Medusa Admin screens | header `x-store: <slug>` (and the token's store claim must match) |
| Storefronts | the publishable key (it belongs to exactly one store) |
| Optional per-store hostname `<slug>.stores.<domain>` (later) | the hostname, for integrations and custom domains |
| Platform API | none (platform schema) |

A token issued for one store is rejected for any other store.

## Integrations
Medusa's secret API keys work per store: a key created in a store's Admin is stored in that store and only valid with that store's selector or hostname.

## CORS and cookies
The backend allows the web origin for Admin and platform calls and any storefront origin for Store calls. Tokens are sent as bearer tokens, so the two servers can live on different hosts.
