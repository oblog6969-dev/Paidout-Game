# Game Version v0.3 (`src/versions/v0.3`)

## Overview
Deterministic reducer-based version (`v0.3`) of Paidout featuring seeded Mulberry32 RNG, structured daily phases (`event`, `actions`, `night`, `summary`, `ending`), `localStorage` autosave/analytics, and Web Audio procedural ambient sound.

## Interface
- Default export `LifeSurvival()`: root React component managing title, run, and ending views `[src/versions/v0.3/Game.tsx:LifeSurvival]`
- Pure reducer and engine helpers: `reducer(s, a)` (`LOAD`, `START`, `TIPS`, `CHOOSE`, `ACT`, `QUIT`, `END_DAY`, `BACK`, `SLEEP`, `NEXT_DAY`), `newRun`, `startDay`, `resolveNight`, `nightOptions`, `nightOutcome`, `applyFx`, `actionStatus`, `pickEvent`, `getEvent`, `rollWeather`, `finish`, `checkDeath`, `scoreOf`, `makeRng` `[src/versions/v0.3/Game.tsx:reducer]` `[src/versions/v0.3/Game.tsx:newRun]`
- Game tables and local storage helpers: `CITIES` (6 cities), `WEATHER` (7 levels), `STATS` (6 stats), `ACTIONS` (15 actions), `EVENTS` (28 events), `REV` (5 job revelations on days 5/10/15/20/25), `ENDINGS` (7 endings), `TIPS`, `KEYS`, `LS`, `track`, `loadSave`, `useAmbient` `[src/versions/v0.3/Game.tsx:CITIES]` `[src/versions/v0.3/Game.tsx:LS]` `[src/versions/v0.3/Game.tsx:useAmbient]`

## Invariants
- All 6 stats are rounded to integers and clamped to `[0, 100]`; `money` and `ap` cannot drop below `0`; `peak` is monotonically updated to `Math.max(s.peak || 0, money)` `[src/versions/v0.3/Game.tsx:applyFx]`
- Run randomness is deterministic via Mulberry32 `makeRng(seed)` with `r.state()` persisted back into `state.rng` `[src/versions/v0.3/Game.tsx:makeRng]`
- `loadSave()` requires `v === 3` and `phase !== "ending"` `[src/versions/v0.3/Game.tsx:loadSave]`
- `reducer` guards phase transitions: `CHOOSE` requires `event`; `ACT`/`END_DAY` require `actions`; `BACK`/`SLEEP` require `night`; `NEXT_DAY` requires `summary` `[src/versions/v0.3/Game.tsx:reducer]`
- Job pay follows `grossPay(d) = 2^(d - 1)` with `taxRate(d)` (`0` for `d <= 10`, `0.3` for `d <= 20`, `0.5` for `d > 20`); quitting sets `hasJob = false` permanently `[src/versions/v0.3/Game.tsx:netPay]`
- `health <= 0` ends the run with `endReason: "died"`; surviving night on `day >= 30` ends with `endReason: "survived"`; ending ID matches first predicate in `ENDINGS` (`fallen` -> `whistle` -> `criminal` -> `hero` -> `billionaire` -> `entrepreneur` -> `survivor`) `[src/versions/v0.3/Game.tsx:ENDINGS]`
- Persisted `localStorage` queues are bounded: `lsg_events` (500), `lsg_runs` (100), `lsg_feedback` (200, text sliced to 1000 chars); run recording is deduplicated per `${run.seed}-${run.day}` `[src/versions/v0.3/Game.tsx:track]` `[src/versions/v0.3/Game.tsx:LifeSurvival]`

## Side Effects
- Reads, writes, and deletes `localStorage` keys `lsg_v3_save`, `lsg_prefs`, `lsg_runs`, `lsg_events`, and `lsg_feedback` `[src/versions/v0.3/Game.tsx:KEYS]`
- Creates, modulates, and closes a Web Audio `AudioContext` when ambient sound is enabled `[src/versions/v0.3/Game.tsx:useAmbient]`
- Injects `<style>` with `@import url('https://fonts.googleapis.com/css2?...')`, schedules 1900ms `setTimeout` timers for floating indicators, and mutates `logRef.current.scrollTop` `[src/versions/v0.3/Game.tsx:CSS]` `[src/versions/v0.3/Game.tsx:Floats]` `[src/versions/v0.3/Game.tsx:RunView]`

## Verification
- Run: `npm test`
