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
- Vercel: CLI updated and logged in; project `paidout-game` created and linked; production deploy of v0.3 (default) is live at https://paidout-game.vercel.app (v2 at `/?v=v2`).
- Vercel could not connect the GitHub repo (the Vercel GitHub app needs access to the private repo), so pushes do not auto-deploy yet. Vercel plugin install failed; MCP is connected.
- Switched hosting target: Vercel project `paidout` (https://paidout.vercel.app) is connected to the private repo `oblog6969-dev/paidout`. Pushed this project there (git remote `paidout`), auto-deploy works; v0.3 is the default, `/?v=v2` loads v2. The earlier `paidout-game` project is no longer used.
- v0.4 started: copy of v0.3 (own save key `lsg_v4_save`), registered as default. First feature: share button on the ending (Record of 30 Days text). Not pushed.
- v0.4 built with delegation: Codex (gpt-6-luna: number keys, case file; gpt-6.1-sol: day pauses, Story/Strategy toggle), Gemini (gemini-4-carbon-high) read-only review, Claude: Record of 30 Days, AP tally, fixes. All merged locally on main, not pushed. Lesson: never `git worktree remove --force` on a worktree with a node_modules junction (it emptied node_modules; restored with `npm ci`).
