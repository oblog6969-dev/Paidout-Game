# Admin Dashboard v0.4 (`src/versions/v0.4/admin`)

## Overview
Local developer dashboard, run-override engine, seeded bot simulator, `localStorage` schema validator/backup tool, and foreground run clock for Paidout `v0.4`.

## Interface
- UI components: `Admin` (tabs: `Stats`, `Controls`, `Data`, `Simulator`), `Controls`, `Data`, `DevBanner`, `Simulator`, `Stats`, `Curve` `[src/versions/v0.4/admin/Admin.tsx:Admin]` `[src/versions/v0.4/admin/Controls.tsx:Controls]` `[src/versions/v0.4/admin/Data.tsx:Data]` `[src/versions/v0.4/admin/DevBanner.tsx:DevBanner]` `[src/versions/v0.4/admin/Simulator.tsx:Simulator]` `[src/versions/v0.4/admin/Stats.tsx:Stats]` `[src/versions/v0.4/admin/Stats.tsx:Curve]`
- Bot simulation: `policies` (`['random-legal', 'keep-job', 'early-quit']`), `Policy`, `simulate`, `SweepRun`, `sweepSummary`, `endingCounts` `[src/versions/v0.4/admin/botEngine.ts:policies]` `[src/versions/v0.4/admin/botEngine.ts:simulate]` `[src/versions/v0.4/admin/botEngine.ts:sweepSummary]` `[src/versions/v0.4/admin/botEngine.ts:endingCounts]`
- Dev overrides: `DevConfig`, `statKeys`, `validateDev`, `hasOverrides`, `readDev`, `prepareRun`, `cityWithOverrides`, `runMeta`, `jumpDay` `[src/versions/v0.4/admin/dev.ts:validateDev]` `[src/versions/v0.4/admin/dev.ts:prepareRun]` `[src/versions/v0.4/admin/dev.ts:cityWithOverrides]` `[src/versions/v0.4/admin/dev.ts:jumpDay]`
- Storage & clock: `knownKeys` (`lsg_runs`, `lsg_events`, `lsg_feedback`, `lsg_prefs`, `lsg_v4_save`, `lsg_dev`), `validateKey`, `readLocal`, `exportLocal`, `parseImport`, `importLocal`, `useRunClock` `[src/versions/v0.4/admin/storage.ts:knownKeys]` `[src/versions/v0.4/admin/storage.ts:validateKey]` `[src/versions/v0.4/admin/storage.ts:importLocal]` `[src/versions/v0.4/admin/useRunClock.ts:useRunClock]`

## Invariants
- `simulate` stamps `dev: true`, seeds bot RNG with `seed ^ 0x12345678`, caps loops at `1000` steps, and throws on illegal/no-op transitions or non-finite money/stats `[src/versions/v0.4/admin/botEngine.ts:simulate]`
- `validateDev` whitelists and bounds `weather` (`0..6`), `start.money` (`0..1e12`), `start.seed` (`0..4294967295`), `start.stats` (`0..100`), `mult` (`0..100`, omitting `1`), and `events`/`flags` `[src/versions/v0.4/admin/dev.ts:validateDev]`
- `parseImport` requires `format === 'paid-out-local-v1'`, keys matching `/^lsg_[a-zA-Z0-9_]+$/`, and valid schemas via `validateKey`; `importLocal` rolls back all prior `localStorage` values on write failure `[src/versions/v0.4/admin/storage.ts:parseImport]` `[src/versions/v0.4/admin/storage.ts:importLocal]`
- `Stats` excludes dev runs/events/feedback by default (`includeDev = false`) and counts `ending !== 'fallen'` as survived `[src/versions/v0.4/admin/Stats.tsx:Stats]`
- `useRunClock` dispatches `CLOCK` only while `view === 'run'`, `run.phase !== 'ending'`, and `!document.hidden` `[src/versions/v0.4/admin/useRunClock.ts:useRunClock]`

## Side Effects
- Reads, writes, and deletes `localStorage` keys (`lsg_*`), subscribes to `window` `'storage'` and `document` `'visibilitychange'` events, schedules `setInterval`/`setTimeout` timers, prompts `window.confirm`, and triggers JSON file downloads via `URL.createObjectURL` `[src/versions/v0.4/admin/Admin.tsx:Admin]` `[src/versions/v0.4/admin/Data.tsx:Data]` `[src/versions/v0.4/admin/Simulator.tsx:Simulator]` `[src/versions/v0.4/admin/useRunClock.ts:useRunClock]`

## Verification
- Run: `npm test`
