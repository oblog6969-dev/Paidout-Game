# Game Version v0.4 (`src/versions/v0.4`)

## Overview
Paidout `v0.4` game engine and UI adding a `case-file` opening phase, mid-run `pause` prompts (days 5, 15, 25), long-press contextual help, dev-override integration, and a local developer admin dashboard.

## Interface
- Default export `LifeSurvival()`: root React component rendering `TitleView`, `CaseFileView`, `RunView`, `EndingView`, `DevBanner`, and long-press help `[src/versions/v0.4/Game.tsx:LifeSurvival]`
- Exported data tables: `CITIES` (6 cities), `WEATHER` (7 levels), `STATS`, `START_STATS`, `ACTIONS` (15 actions), `EVENTS` (28 events), `REV` (5 job revelations), `ENDINGS` (7 endings) `[src/versions/v0.4/Game.tsx:CITIES]` `[src/versions/v0.4/Game.tsx:ENDINGS]`
- Exported pure engine functions: `newRun(cityId, seed, tips)`, `startDay(s)`, `reducer(s, a)`, `makeRng(seed)`, `scoreOf(s)`, `actionStatus(a, s, c)`, `getEvent(id)`, `nightOptions(s, c)`, `cityOf(s)` `[src/versions/v0.4/Game.tsx:reducer]` `[src/versions/v0.4/Game.tsx:newRun]`
- Admin subpackage: [./admin/README.md](./admin/README.md) — local dashboard (`Admin`), dev overrides (`dev.ts`), bot simulator (`botEngine.ts`), storage validation (`storage.ts`), and run clock (`useRunClock.ts`)

## Invariants
- All six stats are clamped to `[0, 100]`; `money` and `ap` are floored at `0`; `peak` tracks `Math.max(peak, money)` `[src/versions/v0.4/Game.tsx:applyFx]`
- `loadSave` requires `v === 3` and `phase !== 'ending'`; legacy arrival saves without `forecast` backfill arrival weather only when `phase === 'case-file' && day === 0 && forecast == null` `[src/versions/v0.4/Game.tsx:loadSave]` `[src/versions/v0.4/Game.tsx:withArrivalWeather]`
- `reducer` strictly phase-gates `BEGIN`, `PAUSE_ANSWER` (days 5/15/25 while `hasJob`), `CHOOSE`, `ACT`, `END_DAY`, `BACK`, `SLEEP`, `NEXT_DAY`, `QUIT`, and `DEV_PATCH` `[src/versions/v0.4/Game.tsx:reducer]`
- `resolveNight` matches `nightOutcome` previews (`-18` food plus cold/hunger penalties or `+4` recovery); `health <= 0` ends as `'died'`, and surviving day `>= 30` ends as `'survived'`; `ENDINGS` match in priority order (`fallen` -> `whistle` -> `criminal` -> `hero` -> `billionaire` -> `entrepreneur` -> `survivor`) `[src/versions/v0.4/Game.tsx:resolveNight]` `[src/versions/v0.4/Game.tsx:finish]`
- All randomness uses deterministic Mulberry32 `makeRng(s.rng)` with `r.state()` persisted to `s.rng`; finished run recording is deduplicated per `runId` `[src/versions/v0.4/Game.tsx:startDay]` `[src/versions/v0.4/Game.tsx:LifeSurvival]`

## Side Effects
- Reads, writes, and clears `localStorage` keys `lsg_v4_save`, `lsg_prefs`, `lsg_runs` (cap 100), `lsg_events` (cap 500), and `lsg_feedback` (cap 200) `[src/versions/v0.4/Game.tsx:KEYS]` `[src/versions/v0.4/Game.tsx:track]`
- Creates Web Audio `AudioContext` for ambient sound, registers global pointer/keyboard/viewport listeners and 500ms `setTimeout` + `navigator.vibrate?.(30)` for long-press help, invokes `navigator.share`/`navigator.clipboard.writeText`, and injects `<style>` with Google Fonts `@import` `[src/versions/v0.4/Game.tsx:useAmbient]` `[src/versions/v0.4/Game.tsx:useLongPressHelp]` `[src/versions/v0.4/Game.tsx:EndingView]`

## Verification
- Run: `npm test`
