# Game Version v2 (`src/versions/v2`)

## Overview
Self-contained prototype version (`v2`) of Paidout implemented as a single React component (`Game.tsx`) with six cities, 30-day survival loop, doubling daily salary, random events, scripted revelations, and six endings.

## Interface
- Default export `Game()`: root React component taking no props, managing screen states `"title"`, `"game"`, and `"ending"` `[src/versions/v2/Game.tsx:Game]`
- Internal UI components: `Particles({ type })`, `StatRing({ value, label, icon, color, danger })`, `CityScene({ city, weather })` `[src/versions/v2/Game.tsx:Particles]` `[src/versions/v2/Game.tsx:StatRing]` `[src/versions/v2/Game.tsx:CityScene]`
- Embedded game tables and handlers: `CITIES` (6 cities), `WEATHERS` (7 weather states), `EVENTS` (14 events), `REVELATIONS` (days 5, 10, 20), `ENDINGS` (6 endings), `doAction` (14 actions), `chooseEv` `[src/versions/v2/Game.tsx:CITIES]` `[src/versions/v2/Game.tsx:WEATHERS]` `[src/versions/v2/Game.tsx:EVENTS]` `[src/versions/v2/Game.tsx:REVELATIONS]` `[src/versions/v2/Game.tsx:ENDINGS]` `[src/versions/v2/Game.tsx:doAction]` `[src/versions/v2/Game.tsx:chooseEv]`

## Invariants
- All six player stats (`health`, `warmth`, `hunger`, `morale`, `energy`, `reputation`) are clamped to `[0, 100]`, and money never drops below `0` `[src/versions/v2/Game.tsx:clamp]` `[src/versions/v2/Game.tsx:doAction]` `[src/versions/v2/Game.tsx:chooseEv]`
- Run length is capped at 30 days; advancing past day 30 or reaching `health <= 0` immediately triggers `doEnd` `[src/versions/v2/Game.tsx:startDay]` `[src/versions/v2/Game.tsx:doEnd]`
- Endings match in priority order: `fallen`, `criminal`, `hero`, `billionaire`, `entrepreneur`, fallback `survivor` `[src/versions/v2/Game.tsx:ENDINGS]` `[src/versions/v2/Game.tsx:doEnd]`
- Action points (`ap`) reset to `4` each day; `doAction` exits early when `ap <= 0`, and `endDay` is blocked while an active `event` is unresolved `[src/versions/v2/Game.tsx:startDay]` `[src/versions/v2/Game.tsx:doAction]` `[src/versions/v2/Game.tsx:endDay]`
- Gross daily pay is `2^(day - 1)` with tax rates `0%` (days 1–10), `30%` (days 11–20), `50%` (days 21–30); `work` requires `hasJob && !injured`, and quitting sets `hasJob = false` permanently `[src/versions/v2/Game.tsx:sal]` `[src/versions/v2/Game.tsx:txr]` `[src/versions/v2/Game.tsx:doAction]`
- `REVELATIONS[day]` overrides random `EVENTS` on days 5, 10, and 20; event choices requiring `needsItem` abort without clearing `event` if the item is missing `[src/versions/v2/Game.tsx:pickEv]` `[src/versions/v2/Game.tsx:chooseEv]`

## Side Effects
- Injects `<style>{CSS}</style>` importing Google Fonts from `fonts.googleapis.com` `[src/versions/v2/Game.tsx:CSS]` `[src/versions/v2/Game.tsx:Game]`
- Schedules uncleaned `setTimeout` timers for floating text (1600ms), night-to-day transitions (700ms), and initial Day 1 setup (100ms) `[src/versions/v2/Game.tsx:addFloat]` `[src/versions/v2/Game.tsx:startDay]` `[src/versions/v2/Game.tsx:startGame]`
- Imperatively mutates `logRef.current.scrollTop` on `dayLog` updates and uses `Math.random()` for weather, events, outcomes, and particles `[src/versions/v2/Game.tsx:Game]` `[src/versions/v2/Game.tsx:genW]`

## Verification
- Run: `npm test`
