# T22 ESLint setup (owner: Claude Opus, lead)
branch: t22-lint
Result:
- Installed @eslint/js, typescript-eslint, globals and eslint-plugin-react-hooks (user approved).
- typescript-eslint does not support TS 7. Following the TS 7.0 announcement ("Running Side-by-Side with TypeScript 6.0"), the packages are aliased:
  - `typescript` -> `@typescript/typescript6` (the TS 6 API, used by typescript-eslint)
  - `@typescript/native` -> `typescript@7` (provides `tsc`, so the build and typecheck still use TS 7)
- eslint.config.js lints v0.5 and the shared code. It ignores the legacy v0.3, v0.4 and v2.
- `no-explicit-any` and the React Compiler-style hook rules (set-state-in-effect, refs, purity) are set to warn.
- Result: 0 errors, 73 warnings. Lint is enabled in CI.
- Vitest now excludes `.worktrees/` and `_to_delete/`.
Follow-up: fix the 11 react-hooks warnings in v0.5 (Game.tsx 929/1203/1547, Tour.tsx 19/103, useRunClock.ts 5), then set those rules back to error.
