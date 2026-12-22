# Two servers: one Next.js frontend, one tenant-aware backend on a single set of Medusa modules

Status: accepted · Date: 2026-12-22 · Supersedes: 0012, 0008 · Builds on: 0009, 0010, 0011

## Context
The user's requirement, stated plainly: one Next.js frontend that looks like Medusa Admin plus our own screens and only calls the backend; one custom backend that handles many users, stores and storefronts and behaves per store exactly like a single Medusa instance. No separate Medusa instances for each user or store, and no per-store module sets either (0012 was still that).

## Decision
- Exactly two servers: `web` (Next.js) and `backend`.
- The backend runs one set of Medusa modules and workflows. Our tenancy layer resolves the store on every request and makes the data connection, providers, events, jobs and files follow it (docs/multi-tenancy.md): one Postgres schema and role per store; routing providers that read the current store's settings.
- Medusa's Admin API, Store API and auth routes stay unchanged, so Medusa's own Admin screens work against the backend for any store.
- `web` contains Medusa's Admin screens (not a hosted Admin per store) plus our screens (docs/frontend.md).
- Spike S0 proves the tenant-aware connection layer and routing providers; spike F1 proves how Medusa's Admin screens are included in the Next.js app.

## Consequences
- No process, port or module set per store. Memory does not grow with the number of stores; storage does.
- Isolation is enforced by the database (per-store roles), not only by code.
- Boot-time provider config becomes call-time config per store.
- Cost: our tenancy layer sits at the lowest data layer and must be proven (S0) and re-verified at every Medusa upgrade.
- Orchestrator prototype and standalone store runtime remain only as reference (`backend/reference/`).
