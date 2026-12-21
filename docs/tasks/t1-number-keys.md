# T1 Number-key choices (easy -> codex gpt-6-luna)
owner: codex | branch: t1-keys | allowed_paths: src/versions/v0.4/Game.tsx
Do: in v0.4 Game.tsx, pressing keys 1-4 picks the matching choice on an event card (EventCard / CHOOSE action). Add a small "1" "2" badge on each choice. Ignore keys when typing in an input/textarea. No new packages.
Done when: `npm run build` passes.
Result:
