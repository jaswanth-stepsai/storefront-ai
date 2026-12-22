# P1 Multi-store Medusa

Status: done

## Goal
Orchestrator creates a store and routes to it.

## Tasks
- [x] Per-store env (DB name, port, secrets)
- [x] Seed script: region, sales channel, stock location, shipping, payment provider, publishable key, sample products
- [x] `POST /stores`: create DB, `medusa db:migrate`, admin user, seed, start process
- [x] Proxy `/m/<slug>/*`; list/stop/restart stores; restart on boot
- [x] Measure per-store RAM and create time (gap G1)

## Done when
- [x] Two stores run side by side with separate data, both reachable through the proxy
