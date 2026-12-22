# P0 Foundation

Status: done · Started: 2026-12-22 · Done: —

## Goal
Repo, plan docs, Medusa base, compose with infra.

## Tasks
- [x] Git repo, branch `feature/mvp`
- [x] Plan docs in the softassist structure
- [x] Medusa starter in `medusa/`
- [x] `docker-compose.yml` with postgres (redis not needed: Medusa uses in-memory events)
- [x] `.env.example` (LLM_*, DB, ports); `.env` git-ignored

## Done when
- [x] `docker compose up postgres redis` is healthy
