# Core Engine (`src/engine`)

## Overview
Minimal pure-function stubs for day progression, daily pay, and initial player stat creation.

## Interface
- `advanceDay(state)` — returns `{ ...state, day: state.day + 1 }` `[src/engine/dayLoop.js:advanceDay]`
- `dailyPay()` — stub returning `0` `[src/engine/salary.js:dailyPay]`
- `createInitialStats()` — returns `{ day: 0, money: 0 }` `[src/engine/stats.js:createInitialStats]`

## Invariants
- `advanceDay(state)` does not mutate `state`; it returns a shallow copy with `day` incremented by `1` `[src/engine/dayLoop.js:advanceDay]`
- `dailyPay()` always returns `0` `[src/engine/salary.js:dailyPay]`
- `createInitialStats()` returns a fresh `{ day: 0, money: 0 }` object on every call `[src/engine/stats.js:createInitialStats]`

## Side Effects
- None

## Verification
- Run: `npm test`
