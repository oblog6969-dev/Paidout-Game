# T24 Unit tests for save.ts (owner: Antigravity)
branch: t24-savetests | allowed_paths: src/versions/v0.5/save.test.ts (new), this file. Do NOT change save.ts or any other code; if you find a bug, report it in Result.
Context: src/versions/v0.5/save.ts stores the run in localStorage key lsg_v5_save as an envelope {schemaVersion, build, savedAt, state}; legacy raw saves (no envelope, has v:3) are migrated; corrupt saves are copied to lsg_v5_save.bak. Vitest runs in the node environment (jsdom is NOT installed): create a small in-memory localStorage stub on globalThis in the test file (getItem/setItem/removeItem/clear, plus a mode that throws QuotaExceededError on setItem), reset it in beforeEach. Mock __APP_VERSION__/__BUILD_SHA__ via vi.stubGlobal if needed, or check how vite.config.ts define works under vitest.
Cover:
1. writeSave then readSave round-trips state; stored value is an envelope with schemaVersion 3, build string, ISO savedAt.
2. Legacy raw v:3 save loads via readSave.
3. Corrupt JSON and wrong-shape saves: readSave returns null, raw is copied to lsg_v5_save.bak, onCorrupt callback fires once.
4. Newer schemaVersion (e.g. 99): readSave returns null and writeSave refuses to overwrite it (returns false, stored value unchanged).
5. writeSave rejects invalid state (missing cityId, v != 3) and returns false when setItem throws (quota).
6. clearSave removes a valid save, refuses (false) to remove a newer-version save.
7. importSave: valid envelope File/Blob -> returns state and stores it; newer version -> throws "newer version"; invalid -> throws. (Node 20+ has global File/Blob; use new File([json], "s.json").)
8. exportSave: returns false when no save. (DOM download path may be skipped in node; note it in Result.)
Use real behavior; read save.ts first.
Rules: Follow CLAUDE.md. Work ONLY inside this worktree and ONLY in allowed_paths. No new packages. Never delete files (move to _to_delete/). Do not commit or push.
Done when ALL pass from this folder: `npm run lint` (exit 0), `npm run typecheck`, `npm test`, `npm run build`. Then append a "Result:" section to this file: what changed, files, anything left open.

## Result:
- **What changed**: Added unit test suite for `src/versions/v0.5/save.ts` covering envelope round-trip (`schemaVersion: 3`, `BUILD` from `vite.config.ts` `define`, ISO `savedAt`), legacy raw `v: 3` migration, corrupt JSON / wrong-shape / unsupported-version backup to `lsg_v5_save.bak` and single `onCorrupt` callback, newer `schemaVersion` (99) read/write/clear/import protection, invalid state & `QuotaExceededError` handling in `writeSave`, `clearSave`, `importSave` (valid, newer version, invalid, quota failure), and `exportSave` returning `false` when no save exists. Uses an in-memory `localStorage` stub on `globalThis` reset in `beforeEach` (with `QuotaExceededError` toggle).
- **Files**:
  - `src/versions/v0.5/save.test.ts` (new, 17 tests)
  - `docs/tasks/t24-savetests.md` (appended Result)
- **Verification**: All passed from this worktree (`npm run lint` exit 0 with 0 warnings in `save.test.ts`, `npm run typecheck` exit 0, `npm test` 3 files / 56 tests passed, `npm run build` exit 0).
- **Bugs / notes left open**:
  - `exportSave()` DOM download path (`URL.createObjectURL`, `document.createElement('a')`, click, revoke) was skipped because Vitest runs in the Node environment without jsdom.
  - Potential bug in `save.ts` (`clearSave`): when `lsg_v5_save` contains corrupt JSON or invalid-shape data, `parseSave(raw)` throws inside `clearSave()`, which is caught by `catch { return false; }`, causing `clearSave()` to refuse/fail to remove a corrupt save instead of clearing it (unlike `writeSave`, which catches `parseSave` errors, backs up to `.bak`, and proceeds). Left untouched per task rules.

