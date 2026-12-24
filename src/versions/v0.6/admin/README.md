# Admin Dashboard v0.6 (`src/versions/v0.6/admin`)

## Overview
Authenticated live and local admin dashboard for Paidout `v0.6`, adding `AdminGate` bearer-key verification, live `/api/analytics` viewing (`LiveStats`), `/api/messages` inbox management (`Messages`), browser-local override gating (`OVERRIDES_KEY`), bot simulator, and `lsg_v6_save` storage tools.

## Interface
- Auth & live API UI: `Admin` (5 tabs: `Stats`, `Controls`, `Data`, `Simulator`, `Messages`), `AdminGate`, `LiveStats`, `Messages`, `savedKey`, `rememberKey`, `forgetKey`, `adminCall`, `allowOverrides` `[src/versions/v0.6/admin/Admin.tsx:Admin]` `[src/versions/v0.6/admin/AdminGate.tsx:AdminGate]` `[src/versions/v0.6/admin/LiveStats.tsx:LiveStats]` `[src/versions/v0.6/admin/Messages.tsx:Messages]` `[src/versions/v0.6/admin/adminApi.ts:adminCall]`
- Local tools & UI: `Controls`, `Data`, `DevBanner`, `Simulator`, `Stats`, `Curve`, `useRunClock` `[src/versions/v0.6/admin/Controls.tsx:Controls]` `[src/versions/v0.6/admin/Data.tsx:Data]` `[src/versions/v0.6/admin/DevBanner.tsx:DevBanner]` `[src/versions/v0.6/admin/Simulator.tsx:Simulator]` `[src/versions/v0.6/admin/Stats.tsx:Stats]` `[src/versions/v0.6/admin/useRunClock.ts:useRunClock]`
- Bot simulation & dev overrides: `policies`, `Policy`, `simulate`, `SweepRun`, `sweepSummary`, `endingCounts`, `DevConfig`, `DEV_TOOLS`, `OVERRIDES_KEY` (`'paid_admin'`), `statKeys`, `validateDev`, `hasOverrides`, `readDev`, `prepareRun`, `cityWithOverrides`, `runMeta`, `jumpDay` `[src/versions/v0.6/admin/botEngine.ts:simulate]` `[src/versions/v0.6/admin/dev.ts:OVERRIDES_KEY]` `[src/versions/v0.6/admin/dev.ts:prepareRun]`
- Storage: `knownKeys` (`lsg_runs`, `lsg_events`, `lsg_feedback`, `lsg_prefs`, `lsg_v6_save`, `lsg_dev`), `validateKey`, `readLocal`, `exportLocal`, `parseImport`, `importLocal` `[src/versions/v0.6/admin/storage.ts:knownKeys]` `[src/versions/v0.6/admin/storage.ts:validateKey]` `[src/versions/v0.6/admin/storage.ts:importLocal]`

## Invariants
- `adminCall` throws if `!res.ok` or the JSON response fails to parse `[src/versions/v0.6/admin/adminApi.ts:adminCall]`
- Dev overrides (`readDev`, `prepareRun`, `cityWithOverrides`, `jumpDay`) are active only when `DEV_TOOLS` is `true` or `localStorage.getItem('paid_admin') === '1'` `[src/versions/v0.6/admin/dev.ts:overridesOn]`
- `validateDev` enforces finite numeric/integer bounds and whitelisted fields; `Controls` rejects unknown event IDs not in `EVENTS` or `REV` `[src/versions/v0.6/admin/dev.ts:validateDev]` `[src/versions/v0.6/admin/Controls.tsx:Controls]`
- `validateKey` unwraps `{ schemaVersion, state }` for `lsg_v6_save` and enforces `v === 3` plus phase-specific invariants; `importLocal` rolls back `localStorage` on error `[src/versions/v0.6/admin/storage.ts:validateKey]` `[src/versions/v0.6/admin/storage.ts:importLocal]`
- `simulate` ignores user dev overrides, stamps `dev: true`, caps at `1000` steps, and throws on illegal/no-op transitions or non-finite values `[src/versions/v0.6/admin/botEngine.ts:simulate]`

## Side Effects
- Sends authenticated `GET`/`POST` HTTP requests to `/api/messages` and `/api/analytics` with `Authorization: Bearer <key>` `[src/versions/v0.6/admin/adminApi.ts:adminCall]` `[src/versions/v0.6/admin/LiveStats.tsx:LiveStats]` `[src/versions/v0.6/admin/Messages.tsx:Messages]`
- Reads/writes/removes `sessionStorage` key `'paid_admin_key'` and `localStorage` keys `'paid_admin'` and `'lsg_*'` `[src/versions/v0.6/admin/adminApi.ts:rememberKey]` `[src/versions/v0.6/admin/adminApi.ts:allowOverrides]` `[src/versions/v0.6/admin/storage.ts:importLocal]`
- Subscribes to `window` `'storage'` and `document` `'visibilitychange'` events, schedules `setInterval`/`setTimeout` timers, prompts `window.confirm`, and triggers JSON downloads via `URL.createObjectURL` `[src/versions/v0.6/admin/Admin.tsx:Admin]` `[src/versions/v0.6/admin/Data.tsx:Data]` `[src/versions/v0.6/admin/Simulator.tsx:Simulator]` `[src/versions/v0.6/admin/useRunClock.ts:useRunClock]`

## Verification
- Run: `npm test`
