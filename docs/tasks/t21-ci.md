# T21 CI workflow (owner: Claude Haiku 5.5)
branch: t21-ci | allowed_paths: .github/workflows/ci.yml, this file.
Spec:
1. File `.github/workflows/ci.yml`. Triggers: pull_request, push to main.
2. Runner ubuntu-latest. actions/checkout@v4, actions/setup-node@v4 with node 22 and npm cache.
3. Steps: `npm ci`, `npm run typecheck`, `npm test -- --passWithNoTests`, `npm run build`.
4. Commented-out `npm run lint` step with note "enable once ESLint config is added".
5. Concurrency group per ref, cancel-in-progress true (superseded runs cancelled).
Rules: no new packages, no commit, no push, no real keys.

## Result:
Added `.github/workflows/ci.yml` per spec. Only that file and this doc were touched. Nothing committed or pushed.
Local checks (Node v24.13.1; CI uses 22):
- `npm run typecheck`: pass (exit 0)
- `npx vitest run --passWithNoTests`: pass (exit 0, no test files found)
- `npm run build`: pass (exit 0)
- `npm ci`: not run locally (CI only)
Open: the lint step is commented out until an ESLint config exists. The workflow itself has not run on GitHub yet.
