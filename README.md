# Storefront AI

Create stores and storefronts with AI. One backend on Medusa's modules serves every store like a single Medusa instance. One web app manages all stores and storefronts; users link each storefront to the store they choose.

- **What it must do:** [docs/requirements.md](docs/requirements.md)
- **How it is built:** [docs/architecture.md](docs/architecture.md), [docs/repos.md](docs/repos.md)
- **Where we are:** [plan/STATUS.md](plan/STATUS.md)

Folders: `web/` (Next.js, frontend only) · `backend/` (Medusa app with our tenancy layer, serves every store).

## Run it

`docker compose up -d --build`, then open http://localhost:3000 (backend on :9000). It works without any settings; copy `.env.example` to `.env` to add an AI key, pictures storage or email.

## Test it

- `pnpm test` in `backend/` and `web/`: no servers needed.
- `pnpm test:stack` in `backend/`: against the running stack. The payment tests use stand-ins for Stripe, Razorpay and Delhivery, so start the stack with `STRIPE_API_BASE=http://host.docker.internal:9912 RAZORPAY_API_BASE=http://host.docker.internal:9911 DELHIVERY_API_BASE=http://host.docker.internal:9911`.

## Medusa updates

Every start updates the template and then every store (`backend/scripts/migrate-stores.mjs`). A store that could not be updated is named in the log; the others keep working. Run the script with a store's slug to try that one again.
