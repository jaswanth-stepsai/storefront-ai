# Repos and folders

Two deployables. For the demo they live in this one repo, one folder each; each folder is self-contained so it can become its own repo unchanged.

| Folder (future repo) | Contains | Responsible for | Never contains |
|---|---|---|---|
| `web/` (`storefront-ai-web`) | One Next.js server: Medusa Admin screens, our screens (stores, storefronts, AI builder, team, providers, platform staff, account), the shell with two sidebars, the storefront renderer, the API client | Drawing screens and calling the backend | Database access, secrets, API routes, business rules, LLM calls |
| `backend/` (`storefront-ai-backend`) | One server: Medusa modules and workflows (one set), the tenancy layer, accounts, stores, team, settings, storefronts, generation, platform routes, migrations, seed | Everything else: many users, stores and storefronts, each store behaving like a single Medusa instance | Forked or rewritten Medusa logic; a Medusa instance per store |

Shared at the repo root: `docker-compose.yml`, `docs/`, `plan/`, `.env.example`.

`backend/reference/` holds verified earlier work to port, then delete:
- `store-runtime/`: a standard Medusa app configuration, seed script and Dockerfile (the blueprint for a store's starting data and provider wiring).
- `legacy-engine/`: the earlier orchestrator prototype (template database clone ideas only).
`backend/src/generation/` is the AI engine, ready to become the `generation` module.

## Version coupling
The Medusa version is pinned in `backend/package.json`. `web` includes the Admin screens of that version. Upgrading Medusa is a deliberate change that re-runs the parity checklist.
