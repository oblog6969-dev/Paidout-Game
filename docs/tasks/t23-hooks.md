# T23 Fix react-hooks warnings in v0.5 (owner: Codex)
branch: t23-hooks | allowed_paths: src/versions/v0.5/Game.tsx (ONLY the hook code at the lines below), src/versions/v0.5/Tour.tsx, src/versions/v0.5/admin/useRunClock.ts, eslint.config.js (only to set the 3 rules back to error), this file
Current warnings (npm run lint):
- Game.tsx 929, 1203, 1547: react-hooks/set-state-in-effect
- Game.tsx 1556: exhaustive-deps (missing prefs.mode)
- Tour.tsx 19: react-hooks/refs (ref read during render)
- Tour.tsx 103: set-state-in-effect
- useRunClock.ts 5: react-hooks/purity (Date.now during render)
- useRunClock.ts 19: exhaustive-deps (missing run; complex expression in deps)
Do:
1. Fix each using the standard React patterns: derive state during render instead of syncing it in an effect, reset state with a key or by "adjusting state while rendering" (prevProp compare), move ref reads into effects/handlers, use lazy useState(() => Date.now()) or read time inside effects/handlers, extract complex deps to variables. Use an eslint-disable line ONLY if a fix would change behavior, with a one-line reason.
2. GAMEPLAY BEHAVIOR MUST NOT CHANGE: same saves, same timers/run clock, same tour steps, same event flow. Keep diffs minimal; no refactors beyond these lines.
3. In eslint.config.js set react-hooks/set-state-in-effect, react-hooks/refs, react-hooks/purity back to 'error' (remove the temporary comment). Leave no-explicit-any as warn.
4. In Result, explain per warning what you changed and why behavior is unchanged.
Rules: Follow CLAUDE.md. Work ONLY inside this worktree and ONLY in allowed_paths. No new packages. Never delete files (move to _to_delete/). Do not commit or push.
Done when ALL pass from this folder: `npm run lint` (exit 0), `npm run typecheck`, `npm test`, `npm run build`. Then append a "Result:" section to this file: what changed, files, anything left open.

## Result:
- `Game.tsx:929` — Derive the scene reaction from the current result items and result ID during render. The effect only expires that ID after the same 1.8 seconds, so the reaction and timer remain the same.
- `Game.tsx:1203` — Store the preview with its phase, day, and AP and clear it during render when those values change. Preview events and reset points remain the same.
- `Game.tsx:1547` — Clear the saved-run UI state during render when the run reaches its ending; the effect still clears the persisted save and records the finished run once.
- `Game.tsx:1556` — Add `prefs.mode` to the autosave effect dependencies. The run summary still uses `run.mode` first, with the same preference fallback.
- `Tour.tsx:19` — Update the close-handler ref in a layout effect; Escape still invokes the latest handler.
- `Tour.tsx:103` — Derive tour visibility from readiness, request, and completion state. The same steps open and close under the same conditions.
- `useRunClock.ts:5,19` — Initialize the clock ref in the effect, and name the run ID and running state used by the dependency list. Foreground ticks, visibility handling, and elapsed time are unchanged.
- `eslint.config.js` — Restore `react-hooks/set-state-in-effect`, `react-hooks/refs`, and `react-hooks/purity` to errors; keep `no-explicit-any` as a warning.
- Files changed: `src/versions/v0.5/Game.tsx`, `src/versions/v0.5/Tour.tsx`, `src/versions/v0.5/admin/useRunClock.ts`, `eslint.config.js`, and this task file.
- Verification: `npm run lint` exits 0 (64 existing `no-explicit-any` warnings), `npm run typecheck` passes, `npm test` passes (39 tests), and `npm run build` passes. Nothing left open for this task.
