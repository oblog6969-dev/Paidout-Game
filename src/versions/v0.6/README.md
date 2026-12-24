# Game Version v0.6 (`src/versions/v0.6`)

## Overview
Latest Paidout game version (`v0.6`) extending `v0.5` with the `walked` ending (8 endings total, quitting ends the run with `endReason: 'quit'`), canvas-rendered PNG share cards (`shareCard.ts`), `lsg_v6_save` persistence, background `/api` sync, and an authenticated live/local admin dashboard.

## Interface
- Default export `LifeSurvival()` and engine/data exports: `CITIES`, `WEATHER`, `STATS`, `START_STATS`, `ACTIONS`, `EVENTS`, `REV`, `ENDINGS` (8 endings: `fallen`, `whistle`, `criminal`, `hero`, `billionaire`, `entrepreneur`, `walked`, `survivor`), `newRun`, `startDay`, `reducer`, `makeRng`, `scoreOf`, `actionStatus`, `getEvent`, `nightOptions`, `cityOf` `[src/versions/v0.6/Game.tsx:LifeSurvival]` `[src/versions/v0.6/Game.tsx:ENDINGS]` `[src/versions/v0.6/Game.tsx:reducer]`
- Character rendering: `Character`, `describeMood`, `WeatherFx`, `CharacterReaction`, `CharacterStats`, `CharacterProps` `[src/versions/v0.6/Character.tsx:Character]` `[src/versions/v0.6/Character.tsx:describeMood]`
- Save persistence: `MIGRATIONS`, `readSave`, `writeSave`, `clearSave`, `exportSave`, `importSave` `[src/versions/v0.6/save.ts:readSave]` `[src/versions/v0.6/save.ts:writeSave]`
- Share card generation: `CardData`, `shareCard(d: CardData): Promise<File>`, `saveFile(file: File): void` `[src/versions/v0.6/shareCard.ts:shareCard]` `[src/versions/v0.6/shareCard.ts:saveFile]`
- Onboarding & reference UI: `Tour`, `useGuideDialog`, `Wiki` `[src/versions/v0.6/Tour.tsx:Tour]` `[src/versions/v0.6/Wiki.tsx:Wiki]`
- Admin subpackage: [./admin/README.md](./admin/README.md) — `AdminGate`, `LiveStats`, `Messages`, `Admin`, `OVERRIDES_KEY` overrides, bot simulator, `lsg_v6_save` storage tools, and run clock

## Invariants
- All 6 stats clamp to `[0, 100]`, `money`/`ap` floor at `0`, PRNG advances deterministically via `makeRng(s.rng)`, and `reducer` strictly phase-gates transitions `[src/versions/v0.6/Game.tsx:applyFx]` `[src/versions/v0.6/Game.tsx:reducer]`
- `health <= 0` ends with `endReason: 'died'`, quitting while alive ends with `endReason: 'quit'`, and surviving day `>= 30` ends with `endReason: 'survived'`; `ENDINGS` evaluate in priority order (`fallen` -> `whistle` -> `criminal` -> `hero` -> `billionaire` -> `entrepreneur` -> `walked` -> `survivor`) `[src/versions/v0.6/Game.tsx:resolveNight]` `[src/versions/v0.6/Game.tsx:finish]`
- Dev runs (`run.dev` or `hasOverrides(devConfig)`) are excluded from remote `sync.*` calls `[src/versions/v0.6/Game.tsx:track]`
- Save envelopes use `SCHEMA_VERSION = 3` at `'lsg_v6_save'` (backup `'lsg_v6_save.bak'`) and refuse to overwrite or delete saves with `schemaVersion > SCHEMA_VERSION` `[src/versions/v0.6/save.ts:KEY]` `[src/versions/v0.6/save.ts:parseSave]`
- `shareCard` renders a fixed `1080x1350` PNG named `'paid-out-record.png'` wrapping story text at `880px` width and throws `'No canvas'` or `'No image'` if canvas context or PNG encoding fails `[src/versions/v0.6/shareCard.ts:shareCard]`

## Side Effects
- Reads/writes `localStorage` (`lsg_v6_save`, `lsg_v6_save.bak`, `lsg_tour_done`, `lsg_prefs`, `lsg_runs`, `lsg_events`, `lsg_feedback`) and enqueues remote telemetry via `sync.runStart`, `sync.runEnd`, `sync.event`, `sync.feedback` `[src/versions/v0.6/Game.tsx:LifeSurvival]` `[src/versions/v0.6/save.ts:writeSave]`
- Creates an offscreen `<canvas>`, awaits `document.fonts?.ready`, encodes PNG blobs, triggers file downloads (`saveFile`, `exportSave`), and invokes `navigator.share`/`navigator.canShare`/`navigator.clipboard.writeText` `[src/versions/v0.6/shareCard.ts:shareCard]` `[src/versions/v0.6/shareCard.ts:saveFile]` `[src/versions/v0.6/Game.tsx:EndingView]`
- Creates Web Audio `AudioContext`, mutates `[data-guide-content].inert` and focus (`useGuideDialog`), attaches global pointer/keyboard/viewport listeners, and schedules timers `[src/versions/v0.6/Game.tsx:useAmbient]` `[src/versions/v0.6/Tour.tsx:useGuideDialog]`

## Verification
- Run: `npm test`
