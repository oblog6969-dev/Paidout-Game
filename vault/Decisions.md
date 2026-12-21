---
tags: [paid-out, decisions]
---
# Decisions

- **TypeScript with `strict: false`** (2026-12-19): the two game files are untyped JS; strict gave 467 errors. Smallest change: loosen config, add types only where needed. Revisit for new code.
- **Convert in place**: keep the existing `Paidout-Game` project and repo.
- **Neon tables**: replace the empty `runs`/`run_events` with `runs`, `events`, `feedback`; show the migration first.
- **Push and Vercel login**: done by the owner; auto mode blocked pushes from the assistant.

- 2026-12-19: delegation setup: Codex writes small/medium tasks in git worktrees (no node_modules link; lead builds in main), Gemini reviews read-only with the diff inlined in the prompt, lead merges. Cursor has no headless CLI here, so it is not used.
- 2026-12-20: **Player ignorance on pay**: the player never sees tomorrow's or day-30 pay; only today's result. Reason: people think in long-term financial terms and that spoils the survival pressure.
- 2026-12-20: **Cold level, not degrees**: the header shows a cold index from weather and city data. No real temperatures until we have a sourced dataset (CLAUDE.md: do not invent real-world data).
- 2026-12-20: **Dashboard is local-only** (`?dev=1`, localStorage, no security). Auth comes with Phase 5.
- 2026-12-20: **New version per feature batch**: v0.5 is a copy of v0.4; old versions stay frozen and reachable with `?v=`.
