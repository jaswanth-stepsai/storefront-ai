# The backend is a NestJS application

Status: superseded by 0014 · Date: 2026-12-22

## Decision
The backend we own is one NestJS (TypeScript) application that hosts every store on one set of Medusa modules: tenancy layer, accounts and stores, settings, storefronts, generation and platform. It has its own Postgres database. The Next.js app holds no logic or data.

## Why
It needs strong module structure, guards and a host for per-store Medusa module sets on Express, and the team knows Nest. Medusa's own project discussion (medusajs/medusa #5250) has no official answer for using Medusa modules inside Nest, so hosting them is proven by spike S0 before the rest is built.

Note (0013): whether the framework underneath is Nest or Medusa's own framework app is decided by spike S0; the requirement is one tenant-aware backend.
