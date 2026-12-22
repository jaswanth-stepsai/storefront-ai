# The backend is a Medusa app with our tenancy layer (not NestJS)

Status: accepted · Date: 2026-12-22 · Supersedes: 0010 · Builds on: 0013

## Context
Decision 0013 needs one set of Medusa modules and workflows serving every store. Medusa's workflows need the Medusa container, so the backend has to be a Medusa framework app anyway. Spike S0 and S6 proved the tenancy layer fits inside one.

## Decision
- `backend/` is a Medusa v2 app (2.18.0 pinned). Our code is added through Medusa's own extension points: file routes under `src/api`, middlewares, and plain services. Nothing in Medusa is patched on disk.
- Tenancy is two small hooks, loaded from `medusa-config.ts`: a knex checkout hook (`pg-hook`) and an HTTP server hook (`http-hook`). See docs/multi-tenancy.md.
- Packaging the tenancy layer and platform code as a Medusa plugin is possible later and not needed now.

## Consequences
- No second framework to run or learn; every Medusa feature, plugin and upgrade path applies as is.
- Our routes live under `/platform` and `/public`; Medusa's own routes are untouched.
