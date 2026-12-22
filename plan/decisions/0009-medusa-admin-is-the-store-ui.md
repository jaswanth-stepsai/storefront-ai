# Medusa Admin is the store management UI

Status: accepted (amended by 0013: Medusa's Admin screens are part of the Next.js app and talk to the backend; no Admin hosted per store)

## Decision
Inside a store, merchants use Medusa's own Admin, served by the backend for that store, embedded in our console with single sign-on (docs/gateway-and-sso.md). We do not rebuild Admin screens. Our own screens cover stores, storefronts, the AI builder, team, providers, and platform staff tools, and use Medusa UI so the product looks consistent.

## Why
Rebuilding screens can never reach parity and falls behind each Medusa release. The embedded Admin is exactly the store's version, with every feature.

## Consequences
- The Admin build is part of the backend image, built once and served for every store.
- Console and stores must share a site or use a fallback so sign-in works in the embed (spike S1).
