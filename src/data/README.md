# Game Data (`src/data`)

## Overview
Shared game data placeholders (`cities`, `endings`, `events`) and sourced city price-level tables with Berlin-normalized item price computation (`cityPrice`).

## Interface
- `cities`: empty array placeholder for city definitions `[src/data/cities.js:cities]`
- `SOURCED_CITIES`: draft sourced records keyed by `new_york`, `tokyo`, `berlin`, `mumbai`, `moscow`, `lagos` containing `{ value, unit, source, retrieved }` entries for `labor`, `winter`, and (for `mumbai`, `moscow`, `lagos`) `blizzard` `[src/data/cities.js:SOURCED_CITIES]`
- `PRICE_LEVEL_SOURCE`: World Bank ICP 2021 URL string `[src/data/cities.js:PRICE_LEVEL_SOURCE]`
- `PRICE_LEVELS`: per-city `{ country, restaurantsHotels, clothing, furnishings, health }` numeric index table `[src/data/cities.js:PRICE_LEVELS]`
- `PRICE_ITEMS`: item `{ base, category }` definitions for `mealCheap`, `mealGood`, `shelter`, `coat`, `blanket`, `medicine` `[src/data/cities.js:PRICE_ITEMS]`
- `cityPrice(cityId, item)`: returns the Berlin-normalized, rounded price for `item` in `cityId` `[src/data/cities.js:cityPrice]`
- `endings`: empty array placeholder for run endings `[src/data/endings.js:endings]`
- `events`: empty array placeholder for Phase 3 event cards `[src/data/events.js:events]`

## Invariants
- `cityPrice(cityId, item)` computes `(PRICE_ITEMS[item].base * PRICE_LEVELS[cityId][category]) / PRICE_LEVELS.berlin[category]` with no runtime bounds/key guard; `item` must exist in `PRICE_ITEMS` and `cityId` in `PRICE_LEVELS` `[src/data/cities.js:cityPrice]`
- `roundPrice` rounds values `>= 10` to whole integers (`Math.round(n)`) and values `< 10` to one decimal place (`Math.round(n * 10) / 10`) `[src/data/cities.js:roundPrice]`
- Every `PRICE_ITEMS` category (`restaurantsHotels`, `clothing`, `furnishings`, `health`) exists on every city entry in `PRICE_LEVELS`, with `base` anchored to Berlin USD scale `[src/data/cities.js:PRICE_ITEMS]` `[src/data/cities.js:PRICE_LEVELS]`
- `SOURCED_CITIES` is draft/unwired reference data (`labor` entries are reference-only and not wired into game pay) `[src/data/cities.js:SOURCED_CITIES]`

## Side Effects
- None

## Verification
- Run: `npm test`
