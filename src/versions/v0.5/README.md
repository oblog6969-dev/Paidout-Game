# Game Version v0.5 (`src/versions/v0.5`)

## Overview
Paidout `v0.5` game engine and UI adding SVG character reactions (`Character`), schema-versioned save envelopes with backup/export/import (`save.ts`), interactive spotlight onboarding (`Tour`), searchable in-game rules (`Wiki`), background `/api` telemetry sync, and a `DEV_TOOLS`-gated local admin dashboard.

## Interface
- Default export `LifeSurvival()` and engine/data exports: `CITIES`, `WEATHER`, `STATS`, `START_STATS`, `ACTIONS`, `EVENTS`, `REV`, `ENDINGS` (7 endings), `newRun`, `startDay`, `reducer`, `makeRng`, `scoreOf`, `actionStatus`, `getEvent`, `nightOptions`, `cityOf` `[src/versions/v0.5/Game.tsx:LifeSurvival]` `[src/versions/v0.5/Game.tsx:reducer]`
- Character rendering: `Character`, `describeMood`, `WeatherFx`, `CharacterReaction`, `CharacterStats`, `CharacterProps` `[src/versions/v0.5/Character.tsx:Character]` `[src/versions/v0.5/Character.tsx:describeMood]`
- Save persistence: `MIGRATIONS`, `readSave`, `writeSave`, `clearSave`, `exportSave`, `importSave` `[src/versions/v0.5/save.ts:readSave]` `[src/versions/v0.5/save.ts:writeSave]` `[src/versions/v0.5/save.ts:importSave]`
- Onboarding & reference UI: `Tour`, `useGuideDialog`, `Wiki` `[src/versions/v0.5/Tour.tsx:Tour]` `[src/versions/v0.5/Tour.tsx:useGuideDialog]` `[src/versions/v0.5/Wiki.tsx:Wiki]`
- Admin subpackage: [./admin/README.md](./admin/README.md) — `DEV_TOOLS`-gated local dashboard, overrides, bot simulator, storage validation, and run clock

## Invariants
- All 6 stats clamp to `[0, 100]`, `money`/`ap` floor at `0`, PRNG advances deterministically via `makeRng(s.rng)`, and `reducer` enforces phase guards across `case-file`, `pause`, `event`, `actions`, `night`, `summary`, and `ending` `[src/versions/v0.5/Game.tsx:applyFx]` `[src/versions/v0.5/Game.tsx:reducer]`
- Dev runs (`run.dev` or `hasOverrides(devConfig)`) are excluded from remote `sync.*` calls; display modes (`story`/`strategy`) and dev visibility flags never mutate stored run state `[src/versions/v0.5/Game.tsx:track]` `[src/versions/v0.5/Game.tsx:resultText]`
- Save envelopes enforce `SCHEMA_VERSION = 3` at `'lsg_v5_save'` with corrupt backup `'lsg_v5_save.bak'`; `writeSave` and `clearSave` refuse to overwrite or delete saves with `schemaVersion > SCHEMA_VERSION`, and `importSave` throws on newer versions `[src/versions/v0.5/save.ts:SCHEMA_VERSION]` `[src/versions/v0.5/save.ts:parseSave]` `[src/versions/v0.5/save.ts:writeSave]`
- `Character` clamps non-finite stats to `50`, scopes SVG IDs via `useId()`, and respects `prefers-reduced-motion: reduce`; `useGuideDialog` traps focus and blocks background shortcuts via capture-phase `stopImmediatePropagation()`; `Wiki` never invokes `action.run` and hardcodes `work` description `[src/versions/v0.5/Character.tsx:clampStat]` `[src/versions/v0.5/Tour.tsx:useGuideDialog]` `[src/versions/v0.5/Wiki.tsx:describeAction]`

## Side Effects
- Reads/writes `localStorage` (`lsg_v5_save`, `lsg_v5_save.bak`, `lsg_tour_done`, `lsg_prefs`, `lsg_runs`, `lsg_events`, `lsg_feedback`) and enqueues remote telemetry via `sync.runStart`, `sync.event`, `sync.runEnd`, `sync.feedback` for non-dev runs `[src/versions/v0.5/save.ts:writeSave]` `[src/versions/v0.5/Game.tsx:LifeSurvival]`
- Triggers save file JSON downloads (`exportSave`), creates Web Audio `AudioContext`, mutates `[data-guide-content].inert` and focus (`useGuideDialog`), attaches global pointer/keyboard/viewport listeners, invokes `navigator.share`/`navigator.clipboard.writeText`, and schedules reaction/float/long-press `setTimeout` timers `[src/versions/v0.5/save.ts:exportSave]` `[src/versions/v0.5/Tour.tsx:useGuideDialog]` `[src/versions/v0.5/Game.tsx:useAmbient]`

## Verification
- Run: `npm test`
