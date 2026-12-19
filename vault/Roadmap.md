---
tags: [paid-out, plan]
---
# Roadmap

## Done
- [x] Phase 1: Vite + React + TypeScript, versions folder, picker

## Next
- [ ] Phase 2: GitHub: small commits, tags `v2` and `v0.3`, README (owner pushes)
- [ ] Phase 3: Neon: tables `runs`, `events`, `feedback` + SQL migration (show before running), `/api` endpoints (`POST /api/run`, `/api/event`, `/api/feedback`, `GET /api/stats`), input validation, rate limiting, background sync (localStorage stays the main save), anonymous player id
- [ ] Phase 4: Vercel: link GitHub repo, set `DATABASE_URL` (Production and Preview), deploy, test one run
- [ ] Phase 5: checks: no secrets in history, both versions load live, offline play works

## Long term (CLAUDE.md phases)
1. Core engine 2. World and economy (8 cities) 3. AI events and story 4. NPCs 5. API and analytics

Rules: the database URL never reaches the browser. Never commit secrets.
