# Open items

Not limits of the product: each is a task with an owner phase and a fallback. Mark resolved with date and answer.

| ID | Open item | Phase | Fallback |
|---|---|---|---|
| S0 (passed 2026-12-22, tests/isolation.mjs) | **Tenant-aware data layer on one set of Medusa modules:** per-store role and search_path set on every pooled connection (patched pg client / MikroORM and knex factories), routing providers, tenant context through events, jobs, workflows, locks. Proves two stores in one process stay isolated under concurrent purchases | P8 (first) | Put a pooler in front that sets the role per connection; shard stores across several copies of the same backend |
| F1 | How Medusa's Admin screens are included in the Next.js app (import dashboard package as client app under `/stores/[slug]/*`, or serve its build same-origin) and how our menu items are added | P9 | Serve the static Admin build under the Next.js server, pointed at the backend |
| S2 | Medusa Admin base URL and store selector injected per store at runtime, not at build | P9 | Header injected by a small fetch wrapper |
| S3 | Connection pool behavior with many stores (role switch cost, pool size, schema count); target hundreds of stores | P8 | Shard over several databases |
| S4 | Per-store migration of a new Medusa version across all schemas in batches | P11 | Hold stores back on the old version |
| S5 (done 2026-12-22, tests/providers.mjs) | Provider routing: stock Stripe/SendGrid/S3/auth providers constructed per store at call time, cache and invalidation | P8 | Wrap per-store provider instances in a small registry |
| S5b (done 2026-12-22, tests/razorpay.mjs) | Razorpay provider + carriers fulfillment provider (Delhivery rates/booking, FedEx rates), per-store config, storefront Razorpay popup and calculated shipping. Verified against local API fakes only | P8 | Real-account checks before production; FedEx labels not built |
| S6 | Hosting Medusa's HTTP routes and middleware under our tenant resolver (Nest vs Medusa framework app) | P8 | Medusa framework app with our modules and middleware |
| S7 | `*.localhost` hostnames in all demo browsers | P8 | Path-based routing in development |
| S8 | Medusa roles/permissions available in 2.18 for team roles | P9 | Owner and staff both map to admin users until available |
| S9 | LLM key was pasted into chat; rotate after the demo | after demo | none |
