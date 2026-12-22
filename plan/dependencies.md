# Dependencies

| Package / tool | Where | Why |
|---|---|---|
| Medusa v2 (`@medusajs/*`, 2.18.0 pinned) | backend | modules, workflows and routes hosted per store; Admin app |
| Medusa framework (`@medusajs/framework`) | backend | our backend is a Medusa app: tenancy layer and platform routes on one set of modules |
| Postgres 16 | compose | backend DB, store template, one DB per store |
| Next.js 16, React 19 | web | console and storefront renderer |
| `@medusajs/ui`, `@medusajs/icons` | web | consistent look with Medusa Admin |
| Zod 4 | backend, web | validate the AI storefront spec |
| `pg` | backend | database access and store DB cloning |
| http-proxy | backend | proxy (only if needed) |
| pnpm 10 (pinned in Dockerfiles) | all | pnpm 12 blocks build scripts by default |
| LLM API (OpenCode Go, `deepseek-v4.1-flash`) | backend | storefront generation; swap by env |
