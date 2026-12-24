# Admin Dashboard v0.5 (`src/versions/v0.5/admin`)

## Overview
Local developer dashboard, build-gated (`DEV_TOOLS`) run-override engine, seeded bot simulator, `localStorage` schema validator/backup tool (supporting `lsg_v5_save` wrapper unwrapping), and foreground run clock for Paidout `v0.5`.

## Interface
- UI components: `Admin` (tabs: `Stats`, `Controls`, `Data`, `Simulator`), `Controls`, `Data`, `DevBanner`, `Simulator`, `Stats`, `Curve` `[src/versions/v0.5/admin/Admin.tsx:Admin]` `[src/versions/v0.5/admin/Controls.tsx:Controls]` `[src/versions/v0.5/admin/Data.tsx:Data]` `[src/versions/v0.5/admin/DevBanner.tsx:DevBanner]` `[src/versions/v0.5/admin/Simulator.tsx:Simulator]` `[src/versions/v0.5/admin/Stats.tsx:Stats]` `[src/versions/v0.5/admin/Stats.tsx:Curve]`
- Bot simulation: `policies`, `Policy`, `simulate`, `SweepRun`, `sweepSummary`, `endingCounts` `[src/versions/v0.5/admin/botEngine.ts:simulate]` `[src/versions/v0.5/admin/botEngine.ts:sweepSummary]` `[src/versions/v0.5/admin/botEngine.ts:endingCounts]`
- Dev overrides: `DevConfig`, `DEV_TOOLS`, `statKeys`, `validateDev`, `hasOverrides`, `readDev`, `prepareRun`, `cityWithOverrides`, `runMeta`, `jumpDay` `[src/versions/v0.5/admin/dev.ts:DEV_TOOLS]` `[src/versions/v0.5/admin/dev.ts:validateDev]` `[src/versions/v0.5/admin/dev.ts:prepareRun]` `[src/versions/v0.5/admin/dev.ts:jumpDay]`
- Storage & clock: `knownKeys` (`lsg_runs`, `lsg_events`, `lsg_feedback`, `lsg_prefs`, `lsg_v5_save`, `lsg_dev`), `validateKey`, `readLocal`, `exportLocal`, `parseImport`, `importLocal`, `useRunClock` `[src/versions/v0.5/admin/storage.ts:knownKeys]` `[src/versions/v0.5/admin/storage.ts:validateKey]` `[src/versions/v0.5/admin/storage.ts:importLocal]` `[src/versions/v0.5/admin/useRunClock.ts:useRunClock]`

## Invariants
- Dev overrides (`readDev`, `prepareRun`, `cityWithOverrides`, `jumpDay`) are disabled unless `DEV_TOOLS` (`import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEV === '1'`) is `true` `[src/versions/v0.5/admin/dev.ts:DEV_TOOLS]` `[src/versions/v0.5/admin/dev.ts:readDev]` `[src/versions/v0.5/admin/dev.ts:prepareRun]`
- `validateDev` whitelists and bounds `weather` (`0..6`), `start` fields, `mult` (`0..100`, omitting `1`), `events`, and `flags` (`pause === false`, `hideEffectPreviews === true`, `hideResultDeltas === true`) `[src/versions/v0.5/admin/dev.ts:validateDev]`
- `validateKey` unwraps `{ schemaVersion, state }` for `lsg_v5_save` and enforces `v === 3` plus phase-specific invariants; `importLocal` atomically restores prior `localStorage` values on write failure `[src/versions/v0.5/admin/storage.ts:validateKey]` `[src/versions/v0.5/admin/storage.ts:importLocal]`
- `simulate` stamps `dev: true`, caps at `1000` steps, and throws on illegal/no-op transitions or non-finite values `[src/versions/v0.5/admin/botEngine.ts:simulate]`
- `useRunClock` dispatches `CLOCK` only while `view === 'run'`, `run.phase !== 'ending'`, and `!document.hidden` `[src/versions/v0.5/admin/useRunClock.ts:useRunClock]`

## Side Effects
- Reads, writes, and deletes `localStorage` keys (`lsg_*`), subscribes to `window` `'storage'` and `document` `'visibilitychange'` events, schedules `setInterval`/`setTimeout` timers, prompts `window.confirm`, and triggers JSON file downloads via `URL.createObjectURL` `[src/versions/v0.5/admin/Admin.tsx:Admin]` `[src/versions/v0.5/admin/Data.tsx:Data]` `[src/versions/v0.5/admin/Simulator.tsx:Simulator]` `[src/versions/v0.5/admin/useRunClock.ts:useRunClock]`

## Verification
- Run: `npm test`
