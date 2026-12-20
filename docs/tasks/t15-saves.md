# T15 Save robustness + version stamping (owner: Codex)
branch: t15-saves | allowed_paths: src/versions/v0.5/save.ts (new), src/versions/v0.5/Game.tsx (ONLY the save/load code around lines 470-580: newRun state, KEYS/store/track, and the place saves are loaded; plus ONE small "Save file" menu entry), src/buildInfo.ts (new), src/vite-env.d.ts, vite.config.ts, package.json ("version" field only), this file
Do NOT touch Game.tsx line ~584 (font @import) or the CITIES table or anything else - other agents own those.
Do:
1. VERSION: set package.json version to "0.5.0". In vite.config.ts add define: __APP_VERSION__ = package version, __BUILD_SHA__ = short git sha if available else "dev" (no new packages; use child_process in config, wrapped in try/catch). src/buildInfo.ts exports APP_VERSION, BUILD_SHA, BUILD = "${APP_VERSION}+${BUILD_SHA}". Declare the globals in src/vite-env.d.ts (create if missing).
2. STAMP: every save envelope and every track() event gets build: BUILD.
3. SAVE ENVELOPE in save.ts: write {schemaVersion, build, savedAt, state}. Current run state uses v:3 -> treat as schemaVersion 3. Ordered MIGRATIONS map (vN -> vN+1); include migration for legacy raw state (no envelope, has v) -> envelope. Unknown/newer version: keep blob, do not overwrite.
4. RECOVERY: wrap parse+validate (basic shape checks: cityId string, day number, seed number). On failure copy raw string to lsg_v5_save.bak, return null, and record a track("save_corrupt"). Handle QuotaExceededError / blocked storage without crashing (return false from write).
5. EXPORT/IMPORT: exportSave() downloads paidout-save-<date>.json; importSave(file) validates + migrates, then loads. Add one small menu/footer entry in the run screen: "Save file: Export | Import" using the existing button style.
6. Replace the current lsg_v5_save reads/writes in Game.tsx with save.ts calls. Old saves (v:3 raw) must still load.
Rules (all tasks): Follow CLAUDE.md. Work ONLY inside this worktree and ONLY in allowed_paths. No new packages. Never delete files (move to _to_delete/). No real keys. Do not invent real-world numbers. Do not commit or push. Short, plain code matching the existing style.
Done when: `npm run build` passes (say so if blocked). Then append a "Result:" section to this file: what changed, files, anything left open.

## Result:

- Set version 0.5.0 and added build SHA constants. Save envelopes and track events now include the build stamp.
- Added v3 save envelopes, legacy raw-save migration, corruption backup, storage failure handling, and run-menu Export/Import.
- Files: `package.json`, `vite.config.ts`, `src/buildInfo.ts`, `src/vite-env.d.ts`, `src/versions/v0.5/save.ts`, `src/versions/v0.5/Game.tsx`, this task file.
- Verification: app and config TypeScript checks passed with build info sent to `NUL`; Vite production build passed with `--configLoader runner`. `npm run build` is blocked because the shared `node_modules/.tmp` directory denies TypeScript build-info writes.
- Open: the admin local-data validator still expects a raw v3 save. Its file is outside this task's allowed paths.
