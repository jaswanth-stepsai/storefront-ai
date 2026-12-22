# One backend hosts every store; each store is a complete Medusa inside it

Status: superseded by 0013 · Date: 2026-12-22 · Supersedes: 0008 · Builds on: 0009, 0010, 0011

## Context
The requirement (docs/requirements.md R1, R2, R6) is that a store behaves exactly like its own Medusa app with every option per store, while the system is one backend built from Medusa's modules with our logic on top. Decision 0008 (a separate Medusa server per store behind an orchestrator) read this wrongly: it made a fleet of Medusa servers. Decisions 0005 to 0007 (one shared Medusa) shared Medusa's configuration across stores.

## Decision
- The backend is one NestJS application. It loads Medusa's modules and workflows itself and builds a **tenant runtime** per store: the full Medusa module set wired to that store's own database and configuration, exposing that store's Admin API, Store API and auth routes (docs/tenant-runtime.md).
- A tenant router maps the request host to the store. Runtimes are created on demand and released when idle.
- No separate Medusa server per store. If one process is not enough, run more copies of the same backend and spread stores across them.
- Spike S0 proves hosting several module sets in one process; the fallback is isolating a runtime in a worker thread or process of the same backend.

## Consequences
- Parity by construction: same Medusa modules and workflows per store.
- Per-store everything, including providers and keys, with no cross-store effects.
- One deployable and one API for the frontend.
- The orchestrator prototype and the standalone store runtime become reference material (`backend/reference/`).
