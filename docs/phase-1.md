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

## Rules
Engine stays pure functions (no UI, no network). See `CLAUDE.md`.
