---
tags: [paid-out, log]
---
# Progress log

## 2026-12-19
- Project folder set up: Vite + React scaffold, README, CLAUDE.md, `.env.example`, `.gitignore`, `docs/plan-summary.md` (from the "1 in 8 Billion" review PDF).
- Moved to the cloned repo `D:\AI\Paidout-Game`; first commits made.
- Neon: project "Paid Out" exists; created tables `runs` and `run_events` (empty, to be replaced by `runs`, `events`, `feedback` after the migration is approved). See `docs/db-schema.sql`.
- Vercel: project creation failed (403 from the connector; CLI login invalid). Owner is fixing login.
- Converted project to TypeScript (Phase 1): `tsc -b` and `npm run build` pass.
- Added both game versions under `src/versions/` (v2, v0.3) with a version picker and `?v=` support. Latest (v0.3) is the default.
- Type fixes only, no game logic changes. `strict` is off for now (467 errors with it on).
- Created this vault.
- Commits pushed to GitHub `main` with tags `v2` and `v0.3`.
- Vercel deploy still blocked: connector returns 403 on project creation, CLI is not logged in. Next: owner runs `vercel login` (or imports the repo at vercel.com/new), then deploy v0.3 (default).
