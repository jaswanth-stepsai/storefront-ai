# Storefronts are separate from stores; shoppers are Medusa customers

Status: accepted · Date: 2026-12-22

## Decision
A storefront is its own record, linked by the user to one store, one of its sales channels and one of its publishable keys (or a draft with no store); a store can have many storefronts and a user any number of both. The link can be changed at any time. Shopper accounts are the store's own Medusa customers (Medusa customer auth), so addresses, order history, groups and group pricing work as in Medusa. Spec, versions, chat, contact messages and newsletter signups are backend data.

## Why
Storefronts are our product; stores are Medusa. Per-store instances remove the earlier reason for our own shopper accounts (customer logins unique across one shared instance).
