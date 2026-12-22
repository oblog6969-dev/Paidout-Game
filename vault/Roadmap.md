---
tags: [paid-out, plan]
---
# Roadmap

## Done
- [x] Phase 1: Vite + React + TypeScript, versions folder, picker

## Next
- [x] Phase 2: GitHub: small commits, tags `v2` and `v0.3`, README (owner pushes)
- [x] Phase 3: Neon: tables `runs`, `events`, `feedback` + SQL migration (show before running), `/api` endpoints (`POST /api/run`, `/api/event`, `/api/feedback`, `GET /api/stats`), input validation, rate limiting, background sync (localStorage stays the main save), anonymous player id
- [ ] Phase 4: Vercel: link GitHub repo (done), set `DATABASE_URL` (Production and Preview; owner), deploy, test one run
- [ ] Phase 5: checks: no secrets in history, both versions load live, offline play works

## Long term (CLAUDE.md phases)
1. Core engine 2. World and economy (8 cities) 3. AI events and story 4. NPCs 5. API and analytics

Rules: the database URL never reaches the browser. Never commit secrets.

## v0.4 (from docs/plan-summary.md)
- [x] Share button on ending (text record)
- [x] Record of 30 Days: story paragraph, hardest night, where the AP went
- [x] Number-key choices (1-4)
- [x] Story / Strategy toggle (arrows vs numbers). Known gap: floating popups, day summary, night notes and job pay still show exact numbers in Story mode
- [ ] Sourced fact on each event card (needs sources)
- [x] Pauses on days 5, 15, 25: "Would you have quit by now?"
- [x] Day 0 case file (share button on case file: not yet)

## v0.5
- [x] Dashboard: hide effect previews / result numbers (player instinct mode)
- [x] Plain-language explanations in long-press pop-ups
- [x] No future job pay shown (player ignorance is part of the design)
- [x] First-visit tour + in-game Wiki
- [x] Animated Character tied to stats and emotion
- [ ] Per-stat hide list in the dashboard (skipped in v0.5)
- [ ] Real temperatures (needs a sourced dataset per city, e.g. published climate averages)
- [ ] Wiki copy in the vault; playtest tour on a real phone

## v0.6
- [x] Quitting ends the run
- [x] Compare score with earlier runs on this device
- [x] Share card image (share or download)
- [ ] Compare with other players (needs the API)
- [ ] City numbers from official and open sources, then scaled for game balance
- [ ] More cities (London, São Paulo suggested)
- [x] Story / Strategy: keep both, Story is the default (decided 2026-12-22)
- [ ] Later: hide the numbers that still show in Story mode (popups, day summary, night notes)
