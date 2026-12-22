# AGENTS.md

Guidance for any coding agent working on storefront-ai. Humans: see README.md. Design: docs/architecture.md. Plan and progress: plan/.

## Before you start: the plan is the source of truth

1. Read `plan/STATUS.md`, then the current phase file in `plan/phases/`. Check `plan/gaps.md` for open items.
2. Follow `plan/decisions/`. To change one, write a new decision; never silently deviate.
3. While working: unknowns/risks → `plan/gaps.md`; out-of-scope ideas → `plan/backlog.md`; new dependency → `plan/dependencies.md`; research → `plan/research/<topic>.md`.
4. When you finish something: tick it in the phase file, update `plan/STATUS.md`, add a dated line to `plan/log/YYYY-MM.md`. Plan updates are part of the change. Full rules: `plan/README.md`.

## What this is

Many merchants sign up, create as many stores and storefronts as they want, design storefronts by chatting with AI, and manage each store with all of Medusa's Admin screens, all from one web app. One backend, built on Medusa's modules with our tenancy layer on top, serves every store as a complete Medusa (own schema, config, providers, users, keys), exactly like a single Medusa instance per store. Users create any number of stores and storefronts and link each storefront to a store. Local Docker demo first; not production. The contract is `docs/requirements.md`.

## Hard constraints

- **A store is a complete Medusa** (R1) and **everything is per store** (R2). Never share Medusa state, config, keys or admin accounts between stores. Never filter, hide or re-implement Medusa features.
- **Two servers** (decision 0013): one Next.js frontend, one backend. The backend is one set of Medusa modules and workflows made tenant-aware (data routed to the store's own schema, providers read per store). No Medusa instance per store or user, no module set per store, no shared config between stores.
- **Medusa's Admin screens are the store UI** (decisions 0009, 0013). Include them all; do not re-draw or trim them. Our own screens: stores, storefronts, AI builder, team, providers, platform staff tools.
- **The frontend is thin** (R6). `web/` has no database, no secrets, no API routes, no business logic; the backend does the work.
- **Wording rule.** Do not write that a store capability is "limited" or "global" in docs, UI or comments. Unknowns are spikes in `plan/gaps.md`.
- **Spec, not code.** The LLM returns a JSON storefront spec validated by Zod; it never writes code that we execute.
- **Provider-agnostic LLM.** OpenAI-compatible via `LLM_BASE_URL/_API_KEY/_MODEL/_HEADERS/_SESSION_HEADER` (OpenCode Go needs a custom User-Agent and `x-opencode-session`, decision 0003).
- **Secrets** never in git, prompts or logs. Env names go in `.env.example`.
- **Plan first.** Contradicting work starts with a new decision, not code.
- Package manager: pnpm. Branch work off `main` with `feature/*`; never push to `main`.

## Layout

```
web/             One Next.js server: Medusa Admin screens, our screens, two-sidebar shell, storefront renderer. Frontend only.
backend/         One backend: Medusa modules + tenancy layer, accounts, stores, settings, storefronts, generation, platform routes. src/generation is the AI engine; reference/ holds the Medusa app blueprint and old orchestrator prototype to port, then delete.
docker-compose.yml   postgres, backend, web
docs/            what the system is (read requirements.md first)
plan/            roadmap, phases, status, gaps (spikes), backlog, decisions, research, log
```

## Commands

- Run everything: `docker compose up -d --build`, then open http://localhost:3000 (backend on 9000). First account to sign up is platform staff.
- Isolation proof (backend running): `node backend/tests/isolation.mjs`.
- Medusa's Admin screens are a copy of its dashboard in `web/admin`, run inside the Next.js app. To take a Medusa upgrade, copy `node_modules/@medusajs/dashboard/src` over it again and re-apply the edits listed in `web/admin/README-ours.md`.
- Local backend dev needs `backend/.env` (DATABASE_URL, JWT_SECRET, COOKIE_SECRET, ACCOUNT_JWT_SECRET, LLM_*); `medusa develop` restarts badly when files change, so rebuild and run `medusa start` from `.medusa/server`.
