# T5 Day 0 case file (easy -> codex gpt-6-luna)
owner: codex | branch: t5-case | allowed_paths: src/versions/v0.4/Game.tsx
Do: after the player picks a city and before day 1, show a "Case file" card once per run: case number (derived from the run seed, e.g. "No. 004821"), city name and icon, the city's flavor text, difficulty, and a Begin button. Add a new run phase or a view state, keep saves loading. Use only data already in CITIES; invent no real-world numbers. No new packages.
Done when: `npm run build` passes (if blocked by sandbox, say so; lead will build).
Result:
