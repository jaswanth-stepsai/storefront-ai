# Shared Medusa code, one DB and process per store

Status: superseded by 0005, re-adopted and extended by 0008 · Date: 2026-12-22

## Context
Many merchants need isolated stores on Medusa v2, which is not natively multi-tenant and reads its DB connection once at boot.

## Decision
One Medusa codebase. Each store gets its own Postgres DB and its own Medusa process, started by the orchestrator. A proxy routes `/m/<slug>/*` to the store's process.

## Consequences
Strong isolation, simple to build. Costs RAM per store; later: idle shutdown or per-store pods (backlog).
