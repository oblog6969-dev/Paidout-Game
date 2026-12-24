# Game Versions Registry (`src/versions`)

## Overview
Ordered registry of lazy-loaded Paidout game versions (`v2`, `v0.3`, `v0.4`, `v0.5`, `v0.6`) and the `latest` pointer selecting the default playable version.

## Interface
- `GameVersion`: `{ id: string; Game: LazyExoticComponent<ComponentType> }` `[src/versions/index.ts:GameVersion]`
- `versions`: ordered `GameVersion[]` registry (`'v2'`, `'v0.3'`, `'v0.4'`, `'v0.5'`, `'v0.6'`) `[src/versions/index.ts:versions]`
- `latest`: `GameVersion` pointing to `versions[versions.length - 1]` (`v0.6`) `[src/versions/index.ts:latest]`
- Subpackages:
  - [./v2/README.md](./v2/README.md) — initial single-file prototype
  - [./v0.3/README.md](./v0.3/README.md) — deterministic reducer engine and Web Audio ambience
  - [./v0.4/README.md](./v0.4/README.md) — case-file phase, pause prompts, long-press help, and local admin
  - [./v0.5/README.md](./v0.5/README.md) — SVG `Character`, versioned `save.ts`, `Tour`, `Wiki`, `/api` sync, and `DEV_TOOLS`-gated admin
  - [./v0.6/README.md](./v0.6/README.md) — latest version with `walked` ending, PNG `shareCard.ts`, and authenticated live/local admin

## Invariants
- New game versions must be appended to the end of `versions` because `latest` is derived as `versions[versions.length - 1]` and serves as the default version `[src/versions/index.ts:versions]` `[src/versions/index.ts:latest]`

## Side Effects
- Deferred dynamic ES module imports (`import('./v2/Game')` through `import('./v0.6/Game')`) wrapped in `React.lazy` execute when a version's `Game` component renders `[src/versions/index.ts:versions]`

## Verification
- Run: `npm test`
