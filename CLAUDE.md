# Paid Out

Tagline: "Everyone gets paid. Few make it out."
AI-powered life survival sim. The player moves through real-world cities under money pressure.

## Stack
- React (JSX) + Vite. Browser only. No backend yet.
- Later: Neon database, Vercel hosting. Do not set these up until told.
- Repo: oblog6969-dev/Paidout-Game (private).

## Rules
- Short, clear steps. Keep token use low.
- Never delete files. Move unwanted files to `_to_delete/` and report it.
- Do not guess API formats. If unsure, ask.
- Ask before installing any package not already listed in the task.
- Never put real keys in files. Use `.env` (ignored) and keep `.env.example` blank.
- Do not push to GitHub until the user says so.
- Keep `neon.ts`, `.neon`, and `@neon/*` packages. Do not use them yet.
- Do not invent real-world data. City and event numbers need a source.
- Never commit `node_modules`, `dist`, `.env`, `*.stale`, `_to_delete`, `.worktrees`.
- Temp dev folders (agent worktrees, logs) go inside this repo under `.worktrees/` (git-ignored), never outside it.
- City pay (`labor`) is a game balance value, not real-world data.

## Layout
- `src/components` UI
- `src/data` cities, events, endings
- `src/engine` salary, stats, day loop (pure functions, no UI)
- `src/ai` narrative stubs only until Phase 3
- `docs/` plan and notes (see `docs/plan-summary.md`)

## Roadmap
1. **Phase 1: Core engine.** Salary, stats, day loop.
2. **Phase 2: World and economy.** 8 cities, real data.
3. **Phase 3: AI events and story.**
4. **Phase 4: NPCs and relationships.**
5. **Phase 5: API and analytics.**

Next after setup: build MVP v0.3 in small phases.
