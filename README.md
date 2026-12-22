# Storefront AI

Create stores and storefronts with AI. One backend on Medusa's modules serves every store like a single Medusa instance. One web app manages all stores and storefronts; users link each storefront to the store they choose.

- **What it must do:** [docs/requirements.md](docs/requirements.md)
- **How it is built:** [docs/architecture.md](docs/architecture.md), [docs/repos.md](docs/repos.md)
- **Where we are:** [plan/STATUS.md](plan/STATUS.md)

Folders: `web/` (Next.js, frontend only) · `backend/` (Medusa app with our tenancy layer, serves every store).

Status: the architecture was reset on 2026-12-22 (decisions 0009 to 0013). The repo does not build until phase P8 lands.
