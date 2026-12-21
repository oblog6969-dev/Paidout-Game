# T20: Vitest unit tests for pure game logic

## Spec
Node-env tests (no jsdom, no new packages). Importing Game.tsx works in node (CSS imports are handled by Vite), so tests import it directly.
- `src/versions/v0.5/Game.test.ts`: makeRng determinism, newRun+startDay for every city, reducer actions (BEGIN, ACT, END_DAY/BACK/SLEEP, QUIT, no-ops, purity), scoreOf, ENDINGS ids.
- `src/versions/v0.5/admin/admin.test.ts`: simulate determinism; all cities x 20 seeds x 3 policies end in a known ENDINGS id, day 1..30, no NaN; sweepSummary/endingCounts; validateDev accept/reject; validateKey accept/reject.

## Result
39 tests pass (`npm test`), `npm run build` passes. No game code changed. No bugs found.
Notes: validateKey signals invalid by throwing (returns undefined when valid). validateDev keeps `flags.pause:false` (non-default) and drops `mult` values equal to 1.
