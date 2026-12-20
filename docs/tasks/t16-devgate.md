# T16 Lock dev tools in production (owner: Claude Sonnet)
branch: t16-devgate | allowed_paths: src/App.tsx, src/versions/v0.5/admin/dev.ts, src/vite-env.d.ts, .env.example (add a commented VITE_ENABLE_DEV= line, blank value), this file
Problem: ?dev=1 opens the admin dashboard for anyone, and lsg_dev overrides from localStorage change the game in production (readDev() in admin/dev.ts is called at run start with no gate).
Do:
1. Add const DEV_TOOLS = import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEV === "1". Put it in admin/dev.ts and export it.
2. readDev() returns the "no overrides" value when !DEV_TOOLS (check what callers expect; keep types). Also cityWithOverrides/jumpDay etc. must be no-ops when !DEV_TOOLS.
3. App.tsx: only lazy-import Admin when DEV_TOOLS (write it so Vite drops the admin chunk from prod builds: e.g. const Admin = DEV_TOOLS ? lazy(...) : null). ?dev=1 ignored in prod.
4. App.tsx: the top-left version dropdown shows only when DEV_TOOLS. In prod always run latest (ignore ?v=).
5. Verify: after npm run build, grep dist/assets for "Admin" / dashboard strings and report whether the admin chunk is gone.
Rules (all tasks): Follow CLAUDE.md. Work ONLY inside this worktree and ONLY in allowed_paths. No new packages. Never delete files (move to _to_delete/). No real keys. Do not invent real-world numbers. Do not commit or push. Short, plain code matching the existing style.
Done when: `npm run build` passes (say so if blocked). Then append a "Result:" section to this file: what changed, files, anything left open.

Result:
- dev.ts: exported DEV_TOOLS; readDev() returns {} when off; prepareRun ignores config, cityWithOverrides and jumpDay are no-ops when off.
- App.tsx: Admin lazy-loaded only when dev tools on; ?dev=1 and ?v= ignored in prod (always latest); version dropdown hidden in prod.
- .env.example: added commented, blank VITE_ENABLE_DEV= line. src/vite-env.d.ts not needed (tsconfig already has vite/client types).
- Note: App.tsx inlines the DEV_TOOLS expression for the Admin import. Using the imported const did NOT let Rollup drop the chunk (cross-module const not folded).
- Verified: npm run build passes. dist/assets has no Admin chunk and no "Loading local dashboard" string. "lsg_dev" still appears in a Game chunk, but readDev() is gated.
- Open: nothing. Not committed.
