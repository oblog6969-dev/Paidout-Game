# T11 Developer dashboard (codex gpt-6.1-sol)
owner: codex | branch: t11-dashboard | allowed_paths: src/versions/v0.4/admin/** (new), src/App.tsx, src/versions/v0.4/Game.tsx (SMALL hooks only, see below)
Read docs/dashboard-research.md first and build its MUST + SHOULD items, browser-only.
Do:
1. Route: `?dev=1` shows the Dashboard (lazy-loaded from src/versions/v0.4/admin/Admin.tsx) instead of the game; a visible "Back to game" link. State clearly in the UI that this is a local dev tool with NO real security (no backend yet).
2. Stats tab (read lsg_runs, lsg_events, lsg_feedback, lsg_prefs, lsg_v4_save): KPI tiles (runs, survival %, avg day, avg score); per-city table (runs, survival %, avg day, avg score); ending breakdown; survival-by-day curve; action/event pick rates; feedback list with up/down ratio. Hide runs flagged dev:true by default (toggle). Charts: simple inline SVG/CSS, no chart package. Dark, readable, mobile-friendly; empty states when no data.
3. Controls tab writing ONE key `lsg_dev` (JSON): force weather index (0-6 or off), start money, start stats + gear (coat/blanket/spot), fixed seed, cold/price/pay multipliers, disabled event ids, pinned event id, feature flags (pause modals on/off). Show a clear "DEV OVERRIDES ACTIVE" banner inside the game while any override is set, and stamp `dev: true` on runs/events started under overrides.
4. Data tab: export all lsg_* keys as a JSON download, import (validate JSON first), clear each key separately with confirm, edit lsg_prefs (sound/tips/mode).
5. Tracking additions in Game.tsx (small): add runId, deathCause, durationMs, and a compact `history` array to the saved run summary; add `ok` to ACT/CHOOSE track events and `answer` to PAUSE_ANSWER. Old saves must still load.
6. Simulator tab: export the needed pure engine pieces from Game.tsx as NAMED exports (keep default export) and run seeded bot sweeps in the Admin (chunked with setTimeout so UI stays responsive, N runs x city x policy: random-legal, keep-job, early-quit). Show survival matrix, avg day, ending counts, and flag endings never reached. Bots must only pick legal options (use actionStatus/choice rules).
Keep Game.tsx changes minimal; another branch (t9-intro) is editing CaseFileView, Scene and newRun/startDay at the same time. Put dashboard CSS in its own file/const. No new packages. Invent no real-world data.
Done when: `npm run build` passes (if blocked say so).
Result:
