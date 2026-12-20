# T17 Source the city economy numbers (owner: Antigravity / Gemini)
branch: t17-sources | allowed_paths: docs/city-sources.md (new), src/data/cities.js, this file. READ-ONLY: src/versions/v0.5/Game.tsx (CITIES table, lines 18-27).
Problem: CLAUDE.md says "Do not invent real-world data. City and event numbers need a source." The CITIES table in Game.tsx has unsourced real-world-looking numbers: labor (daily casual wage USD), mealCheap, mealGood, shelter (one night), coat, blanket, medicine, plus winter (0-5) and blizzard (probability).
Do:
1. For each city in that table and each real-world field, find a public, citable source (e.g. Numbeo, official statistics offices, ILO, minimum wage laws, shelter/hostel price listings, climate normals from national weather services). Use web search. Convert to USD with the stated FX source and date.
2. docs/city-sources.md: one table per city: field | current game value | sourced value | unit | source URL | retrieved date | note. Mark each row OK (within ~20%), CHANGE, or NO SOURCE. Game-design fields (difficulty, charity, flavor, sky) = "design, not real data".
3. src/data/cities.js: export SOURCED_CITIES = { cityId: { field: { value, unit, source, retrieved } } } with ONLY values you actually sourced. No guesses. Leave a field out if no source.
4. Do NOT edit Game.tsx. The lead will wire it after review.
Rules (all tasks): Follow CLAUDE.md. Work ONLY inside this worktree and ONLY in allowed_paths. No new packages. Never delete files (move to _to_delete/). No real keys. Do not invent real-world numbers. Do not commit or push. Short, plain code matching the existing style.
Done when: `npm run build` passes (say so if blocked). Then append a "Result:" section to this file: what changed, files, anything left open.

## Result:
- **What changed**: Sourced real-world economy and climate benchmarks (2026 minimum wages, Numbeo meals, BudgetYourTrip/Hostelz hostel dorms, Uniqlo/Sportmaster coats, IKEA/Hoff/Jumia fleece blankets, Expatistan 6-day OTC cold medicine, and 1991–2020 official national weather service climate normals) for all 6 cities in `Game.tsx` (`new_york`, `tokyo`, `berlin`, `mumbai`, `moscow`, `lagos`), converted to USD using dated central-bank FX rates (Federal Reserve H.10 Dec 11/14, 2026; Bank of Russia Dec 19–20, 2026; Central Bank of Nigeria Dec 18, 2026). Did not edit `src/versions/v0.5/Game.tsx`.
- **Files**:
  - `docs/city-sources.md` (new): FX table, benchmark definitions, and per-city comparison tables marking each field `OK`, `CHANGE`, `NO SOURCE`, or `design, not real data`.
  - `src/data/cities.js` (updated): exported `SOURCED_CITIES` with only sourced values (`{ value, unit, source, retrieved }`), omitting unsourced fields and keeping `export const cities = []`.
  - `docs/tasks/t17-sources.md` (updated): appended this Result section.
- **Build**: `npm.cmd run build` (`tsc -b && vite build`) passed (PowerShell script policy blocked `npm.ps1`, so `npm.cmd` was used).
- **Left open**:
  - `NO SOURCE` fields omitted from `SOURCED_CITIES`: `blizzard` daily probability for `new_york`, `tokyo`, and `berlin` (weather agencies report snow days/storms, not daily blizzard probability); `shelter` single dorm-bed average for `moscow` (only a ₽900–₽1,500 range on Sutochno.ru/Trip.com or combined hotel/hostel average on BudgetYourTrip); `coat` for `lagos` (winter coats are not a standard local retail category in tropical Lagos).
  - Lead review needed on wiring `SOURCED_CITIES` into `Game.tsx`, deciding how to map real 8h statutory wages and °C winter normals onto game balance scales (e.g., partial-day informal labor vs statutory 8h day, and `winter` 0–5 ordinal rating where `tokyo` [5.4 °C] and `mumbai` [24.9 °C] currently appear overstated).

