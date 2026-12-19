# T4 Story / Strategy toggle (medium -> codex gpt-6.1-sol)
owner: codex | branch: t4-toggle | allowed_paths: src/versions/v0.4/Game.tsx
Do: add a Story / Strategy toggle (prefs key `mode`, default "story", saved with prefs like `sound` and `tips`, shown on the title screen). Story mode shows arrows (up/down, one to three) instead of exact numbers on action and event effect chips (Chips component) and stat rings. Strategy mode shows the exact numbers as today. Do not change game balance or engine rules. No new packages.
Done when: `npm run build` passes (if blocked by sandbox, say so; lead will build).
Result:
