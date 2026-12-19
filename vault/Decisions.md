---
tags: [paid-out, decisions]
---
# Decisions

- **TypeScript with `strict: false`** (2026-12-19): the two game files are untyped JS; strict gave 467 errors. Smallest change: loosen config, add types only where needed. Revisit for new code.
- **Convert in place**: keep the existing `Paidout-Game` project and repo.
- **Neon tables**: replace the empty `runs`/`run_events` with `runs`, `events`, `feedback`; show the migration first.
- **Push and Vercel login**: done by the owner; auto mode blocked pushes from the assistant.
