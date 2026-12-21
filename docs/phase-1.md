# Phase 1: Core engine (MVP v0.3 start)

Goal: a playable 30-day loop with money pressure, no UI polish, no AI, no database.

## Small steps
1. `src/engine/stats.js`: define player state (day, money, plus stats you choose).
2. `src/engine/salary.js`: daily pay and costs rules.
3. `src/engine/dayLoop.js`: advance day, apply pay and costs, check end (day 30 or broke).
4. `src/components/`: minimal screen showing day, money, and one "next day" button.
5. Hook engine to UI. Add the "quit or keep the job" decision.

## Open questions (need your answers, nothing is invented)
- Which stats besides money? (e.g. health, energy, mood)
- Starting money, daily costs, and pay: placeholder values, or a real city first?
- Which single city for v0.3?
- What ends a run early (money below zero? stat at zero?)
- Story / Strategy toggle now or later?

## Answers (2026-12-21)
- Stats: keep the six in the game.
- City numbers: official and open sources only. Items with none stay marked as estimates.
- Cities: look for more candidates.
- A run ends early on quit or health 0 (v0.6).
- Story / Strategy toggle: already in the game since v0.4.

## Rules
Engine stays pure functions (no UI, no network). See `CLAUDE.md`.
