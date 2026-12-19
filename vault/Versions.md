---
tags: [paid-out, versions]
---
# Versions

| Version | Source | Folder |
|---|---|---|
| v2 | life_survival_game.jsx | `src/versions/v2/Game.tsx` |
| v0.3 | life_survival_game_v03.jsx | `src/versions/v0.3/Game.tsx` |
| v0.4 | copy of v0.3 + features from `docs/plan-summary.md` | `src/versions/v0.4/Game.tsx` (latest, default) |

## Add a new version (v0.4+)
1. Create `src/versions/v0.4/Game.tsx` with a default-exported component.
2. Add `{ id: 'v0.4', Game: lazy(() => import('./v0.4/Game')) }` at the END of `src/versions/index.ts`.
3. Run `npm run build`.
4. Commit, tag `v0.4`.
5. Open `/?v=v0.4`. The last entry is the default.
