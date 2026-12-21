---
tags: [paid-out, versions]
---
# Versions

| Version | Source | Folder |
|---|---|---|
| v2 | life_survival_game.jsx | `src/versions/v2/Game.tsx` |
| v0.3 | life_survival_game_v03.jsx | `src/versions/v0.3/Game.tsx` |
| v0.4 | copy of v0.3 + features from `docs/plan-summary.md` | `src/versions/v0.4/Game.tsx` |

## Add a new version (v0.4+)
1. Create `src/versions/v0.4/Game.tsx` with a default-exported component.
2. Add `{ id: 'v0.4', Game: lazy(() => import('./v0.4/Game')) }` at the END of `src/versions/index.ts`.
3. Run `npm run build`.
4. Commit, tag `v0.4`.
5. Open `/?v=v0.4`. The last entry is the default.

## v0.6 (latest, default)
Copy of v0.5 with: quitting ends the run, comparison with earlier runs, share card image (`shareCard.ts`). Folder `src/versions/v0.6/`. Save key `lsg_v6_save`. Dashboard: `/?dev=1`.

## v0.5
Copy of v0.4 with: effect-visibility dashboard switches, plain explanations in pop-ups, no future-pay hints, first-visit tour, in-game Wiki, animated Character. Folder `src/versions/v0.5/` (Game.tsx, Character.tsx, Tour.tsx, Wiki.tsx, admin/). Save key `lsg_v5_save`. Dashboard: `/?dev=1`.
