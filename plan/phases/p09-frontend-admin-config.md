# P9 Admin in the console, SSO, per-store config, team

Status: done · Decisions: 0009, 0013 · Design: docs/frontend.md

## Tasks
- [x] `web`: shell with collapsible parent rail and child sidebar; `/` redirect; login and signup; Stores list and create; Medusa UI styling
- [x] Medusa Admin screens inside the Next.js app, calling the backend with the store selector and store session token (spike F1)
- [x] Team: add members, create their Medusa users in the store
- [x] `settings`: per-store providers (Stripe, Razorpay, carriers), applied by dropping that store's cached providers; email and files provided by the platform
- [x] Store lifecycle UI: status, size, backup, duplicate, delete

## Done when
- [x] A merchant opens a store from the console and is in its Admin without entering credentials; no Medusa screen is re-drawn by us
- [x] Changing a provider key in store 1 changes nothing in store 2
