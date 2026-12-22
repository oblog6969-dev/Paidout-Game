# T25 Rename "Paid Out" to "Paidout" in v0.6 import error message (owner: Codex)
branch: t25-error-text | allowed_paths: src/versions/v0.6/admin/storage.ts, this file.
Context: src/versions/v0.6/admin/storage.ts line 68 (parseImport) throws `Expected a Paid Out JSON export (paid-out-local-v1).` Change ONLY the words "Paid Out" to "Paidout" inside that message string. Do NOT change the `'paid-out-local-v1'` format ID (in the check or the message) or any other string, key or code.
Rules: Follow CLAUDE.md. Work ONLY inside this worktree and ONLY in allowed_paths. No new packages. Never delete files. Do not commit or push.
Done when: `npm run typecheck` and `npm run build` pass from this folder (run `npm ci`/install is NOT allowed; if node_modules is missing, report it in Result and stop). Then append a "Result:" section to this file: what changed, files, anything left open.

## Result:

Changed the requested error text from "Paid Out" to "Paidout" in src/versions/v0.6/admin/storage.ts; the paid-out-local-v1 format ID remains unchanged. Files changed: src/versions/v0.6/admin/storage.ts and this task file.

Checks: `npm run typecheck` and `npm run build` both pass (exit 0). Codex's first run could not finish them because `@neondatabase/serverless` (already listed in package.json) was not installed; after `npm install` in the main repo, both passed. No package files changed.
