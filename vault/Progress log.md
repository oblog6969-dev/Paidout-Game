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
- 2026-12-20: v0.4 polish (merged, not pushed): readable text + plain wording (Gemini), sound on by default with unlock on first tap, long-press help pop-up with haptics (Codex), arrival intro + weather/cold-level header + ⓘ badge, developer dashboard at `?dev=1` (Stats, Controls, Data, Simulator; research by Gemini in `docs/dashboard-research.md`; build by Codex).
- 2026-12-20: **v0.5 started** (copy of v0.4, own save key `lsg_v5_save`, default). Added: dashboard "Effect visibility" switches (hide effect previews / hide result numbers, so the player relies on instinct); plain-language `explain` text for every action, event choice and sleep option, shown first in the long-press pop-up; future job pay removed from the Work card and from help text; first-visit 7-step tour + in-game Wiki (searchable, actions list generated from data); new animated SVG `Character` (Gemini) with mood from stats, weather, night, coat/blanket/dog, brief reaction after actions; scene enlarged. Built with delegation: Codex gpt-6.1-sol (rules UI, tour/wiki, dashboard), Gemini gemini-4-neon-high (character, dashboard research), Claude (merge, character integration, docs).
- Lessons: `agy` headless needs `--settings` with `permissions.allow` `write_file(<abs path>)` and a prompt that forbids shell commands (otherwise it is auto-denied). Codex worktrees have no node_modules, so the lead builds after merging. Parallel branches that touch one big file conflict; keep new UI in new files and merge by hand.
- 2026-12-20: v0.5 intro card (`IntroCard` in `Game.tsx`): shown after picking a city, before the case file; local state only, no save change. Checked in browser (Berlin). Not pushed.
- 2026-12-21: Neon: added indexes on `run_id` and `created_at`; new Neon branch `preview` for Vercel Preview. Built `/api` (run, event, feedback, stats) with `@neondatabase/serverless`, input checks and rate limits, plus background sync (`src/sync/outbox.ts`) from v0.5. Privacy page and feedback wording updated. Owner still to set `DATABASE_URL` in Vercel and fill the legal placeholders (incl. `[RETENTION PERIOD]`).
- 2026-12-21: v0.6 (copy of v0.5, own save key `lsg_v6_save`, default): quitting ends the run, comparison with earlier runs, share card image. Build, 114 tests and a browser check passed. PR #4.
- 2026-12-22: PR #4 (v0.6) merged. Owner played a game and quit successfully. Story/Strategy: keep both, Story default; fix the leftover numbers in Story mode later.
- 2026-12-25: Bootstrapped 21 EGM `README.md` contracts (root blueprint in `README.md` + 20 code/schema directories across `api/`, `docs/`, `server/`, `src/`, and `src/versions/`). Ran `egm-drift-report`: no drift detected (0 broken links, 0 unlisted exports, 0 broken citations). Noted `src/components/ErrorBoundary.tsx` still points `SAVE_KEY` at `'lsg_v5_save'` instead of `'lsg_v6_save'`. No source code modified or committed.
