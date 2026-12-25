# Dev progress (2026-12-25)

Latest version: **v0.6** (default). Older versions stay at `/?v=`. Dashboard: `/admin` on the live site (needs `ADMIN_KEY`), or `/?dev=1` (dev builds only, or `VITE_ENABLE_DEV=1`; no auth).

## Done
- v0.4 polish: readable text, plain wording, sound on by default, long-press help + haptics, arrival intro, weather/cold-level header, ⓘ badges.
- Dashboard: Stats, Controls (overrides in `lsg_dev`), Data, Simulator (bot sweeps).
- v0.6: quitting ends the run (new ending "The One Who Walked"), comparison with earlier runs on this device, hardest day = biggest health drop, share card image. Own save key `lsg_v6_save`.
- v0.5: effect-visibility switches, plain explanations, no future-pay hints, first-visit tour, Wiki, animated Character, intro card after city pick (common sense + analysis, then case file).

- Launch prep (client-only): error boundary, save envelope + migrations + export/import, prod dev-tool gate, legal pages, meta/fonts/LICENSE, build stamp, Vitest (57 tests), ESLint, CI, Vercel Analytics. Details: `docs/launch-readiness.md` section 0.
- 2026-12-22 results: owner played a game and quit successfully. Story/Strategy: keep both, Story is the default.
- 2026-12-25: Bootstrapped 21 EGM `README.md` contracts (root blueprint in `README.md` + 20 code/schema directories across `api/`, `docs/`, `server/`, `src/`, and `src/versions/`). Verified with `egm-drift-report`: no drift detected, 0 broken links, 0 unlisted exports, 0 broken citations. No source code modified or committed.

## Checks
`npm run typecheck`, `npm test`, `npm run lint`, `npm run build`. CI runs all four on push/PR.

## Not done / next
- Owner: lawyer review. Game data older than 12 months is deleted daily by `/api/cleanup`. Privacy no longer states a 12-month period (changed 2026-12-25): game data and messages are kept only as long as needed, and users can ask for deletion. The job does not delete support messages, so delete them by hand once dealt with. High legal items are fixed; medium/low ones are listed in `docs/legal-review.md`.
- Live at https://paidout.vercel.app (Vercel project `paidout`, analytics on). Pushing to `main` on `Paidout-Game` deploys automatically.
- Per-stat hide list; real temperatures (needs source); sourced fact per event card.
- Test intro card, tour, Wiki and Character on a real phone.
- Update `SAVE_KEY` in `src/components/ErrorBoundary.tsx` (currently `'lsg_v5_save'`) to match latest `v0.6` (`'lsg_v6_save'`).

## Tasks
See `docs/tasks/` (t1-t24: task, owner, result; two files share t14). Agent worktrees go in `.worktrees/` (git-ignored); the t14-t24 ones were moved to `_to_delete/worktrees/`.
