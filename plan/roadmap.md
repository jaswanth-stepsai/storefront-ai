# Roadmap

Goal: Docker demo to show others, built in a few hours. Order matters.

| # | Phase | Status | Outcome |
|---|---|---|---|
| P0 | [Foundation](phases/p00-foundation.md) | done | Repo, plan docs, Medusa starter, docker-compose with postgres + redis |
| P1 | [Multi-store Medusa](phases/p01-multistore-medusa.md) | done | Orchestrator creates a store (DB, migrate, seed, run) and proxies by slug |
| P2 | [Spec + renderer](phases/p02-spec-renderer.md) | done | Zod store spec, 2-3 templates, storefront at /s/[slug] with products, cart, checkout |
| P3 | [Chat generation](phases/p03-chat-generation.md) | done | OpenAI-compatible client, spec generate + patch, versions + undo |
| P4 | [Dashboard](phases/p04-dashboard.md) | done | Create-store flow, chat + live preview, Medusa Admin link |
| P5 | [Demo packaging](phases/p05-demo.md) | done (browser test pending) | Single `docker compose up`, seeded demo, browser test with video |
| P6 | [Single Medusa + one app](phases/p06-single-medusa-one-app.md) | dropped | Replaced by decision 0013 |
| P7 | [Production UI, full Medusa](phases/p07-production-ui-full-medusa.md) | dropped | Replaced by decision 0013 |
| P8 | [Backend + tenancy layer](phases/p08-backend-tenancy.md) | done | One backend, one set of Medusa modules, many stores (S0 passed) |
| P9 | [Frontend, Medusa Admin screens, config, team](phases/p09-frontend-admin-config.md) | done (providers pending) | Next.js shell with Medusa Admin screens and our screens |
| P10 | [Storefronts](phases/p10-storefronts.md) | done | Any number of storefronts linked to stores by the user, AI builder, renderer on the store's Store API |
| P11 | [Parity + scale verification](phases/p11-parity.md) | todo | Every checklist row verified, scale test |
| P12 | [Design engine and builder](phases/p12-design-engine.md) | done | Layout catalog, tokens, micro styles, CMS, visual builder |
| P13 | [Bigger design catalog and platform improvements](phases/p13-more-design.md) | in progress | Templates, more sections and options, AI for one part, platform hardening |

Later (backlog): real payment go-live, custom domains/SSL, billing, worker nodes, prod hardening.
