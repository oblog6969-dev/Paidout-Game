# T4 Story / Strategy toggle (medium -> codex gpt-6.1-sol)
owner: codex | branch: t4-toggle | allowed_paths: src/versions/v0.4/Game.tsx
Do: add a Story / Strategy toggle (prefs key `mode`, default "story", saved with prefs like `sound` and `tips`, shown on the title screen). Story mode shows arrows (up/down, one to three) instead of exact numbers on action and event effect chips (Chips component) and stat rings. Strategy mode shows the exact numbers as today. Do not change game balance or engine rules. No new packages.
Done when: `npm run build` passes (if blocked by sandbox, say so; lead will build).
Result:
Implemented in src/versions/v0.4/Game.tsx: title-screen Story / Strategy toggle, persisted `mode` preference defaulting to `story`, arrow bands for effect chips (including night choices) and stat rings/current previews, and unchanged exact values in Strategy. Engine and balance unchanged.
Validation: `git diff --check` passed. `npm.cmd run build` blocked because the local TypeScript executable is missing (`'tsc' is not recognized`; node_modules/.bin/tsc.cmd is absent). No packages installed; lead must build with dependencies available. No commit or push.
