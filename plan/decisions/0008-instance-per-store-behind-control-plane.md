# Each store is its own Medusa, run and routed by our control plane

Status: superseded by 0012 · Date: 2026-12-22 · Supersedes: 0005, 0006, 0007 · Re-adopts and extends: 0001

## Context
The requirement (docs/requirements.md R1, R2) is that a store behaves exactly like its own Medusa v2 app, with every configuration option and every Admin and API feature, for as many stores as we can host. Approaches that put all stores in one Medusa (0005 to 0007) make Medusa's per-instance configuration (regions, currencies, tax, payment and shipping providers, users, API keys) shared and force us to re-implement or filter Medusa's Admin. That works against R1 and R2.

## Decision
- Every store is a separate Medusa process with its own database, secrets, environment and file prefix, all from one image (`store-runtime`).
- We build a **control plane** (NestJS, decision 0010) that creates, starts, stops, wakes, configures, backs up and deletes instances, and routes every request to the right one through a gateway.
- The control plane never implements commerce. The runtime has no multi-tenant code.
- Density comes from idle stop, on-demand wake, a running cap and worker nodes (docs/store-instances.md).

## Consequences
- Parity is by construction: same code as a vanilla Medusa.
- Per-store everything, including boot-time providers, with no cross-store effects.
- Cost is memory per running instance (about 340 MB measured) and a few seconds to wake; both are tuned by the density levers.
- The code written for the shared-Medusa approach (tenancy module, scoped admin proxy, routing providers, Next.js server logic) is removed; the generation code and the verified prototype orchestrator are kept as sources for the new modules.
