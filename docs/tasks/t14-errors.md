# T14 Error boundary + global error handlers (owner: Claude Haiku)
branch: t14-errors | allowed_paths: src/components/ErrorBoundary.tsx (new), src/main.tsx, this file
Do:
1. New React class component ErrorBoundary. On render error show a calm full-screen fallback: "Something broke. Your save is safe." + buttons "Reload" (location.reload) and "Start fresh" (asks confirm, then removes ONLY localStorage key lsg_v5_save after copying it to lsg_v5_save.bak, then reloads). Plain inline styles, dark background, readable on mobile.
2. Log the error via console.error and push a record {type:"error", msg, stack (first 500 chars), t: Date.now()} onto localStorage key lsg_errors (keep last 50; all storage in try/catch).
3. In src/main.tsx wrap <App/> in <ErrorBoundary>. Add window "error" and "unhandledrejection" listeners that write the same lsg_errors record (do not show the fallback for these).
4. Export a tiny helper reportError(err, context?) from the same file so others can reuse it later.
Rules (all tasks): Follow CLAUDE.md. Work ONLY inside this worktree and ONLY in allowed_paths. No new packages. Never delete files (move to _to_delete/). No real keys. Do not invent real-world numbers. Do not commit or push. Short, plain code matching the existing style.
Done when: `npm run build` passes (say so if blocked). Then append a "Result:" section to this file: what changed, files, anything left open.

Result:
- Added `src/components/ErrorBoundary.tsx`: class `ErrorBoundary` (calm dark full-screen fallback, "Reload" and "Start fresh" buttons; Start fresh confirms, copies `lsg_v5_save` to `lsg_v5_save.bak` (only if a save exists), removes `lsg_v5_save`, reloads; no reload if the backup write fails).
- Same file: `reportError(err, context?)` logs via console.error and appends `{type:"error", msg, stack (500 chars), t}` to `lsg_errors` (last 50). All storage calls are in try/catch. `context` is prefixed to `msg`.
- Same file: `installGlobalErrorHandlers()` adds window `error` and `unhandledrejection` listeners that call reportError (no fallback shown).
- `src/main.tsx`: calls `installGlobalErrorHandlers()` and wraps `<App/>` in `<ErrorBoundary>`.
- `npm run build` passes (tsc -b + vite build). No new packages, no files deleted, nothing committed.
- Open: the fallback is not tested in a browser (no render error was forced).
