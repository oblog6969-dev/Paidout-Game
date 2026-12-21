# Paid Out

> Everyone gets paid. Few make it out.

An AI-powered life survival sim for the browser. You move through real-world cities under money pressure and try to make it out.

**Status:** early setup. React + Vite, browser only, no backend.

## Run it

Requires Node 20+ (developed on Node 24) and npm.

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

Other scripts: `npm run build`, `npm run preview`.

## Versions

Each game version lives in `src/versions/<id>/Game.tsx` and is listed in `src/versions/index.ts`. The last entry is the default; open another with `?v=v2`.

**Add a new version:** create `src/versions/v0.4/Game.tsx` (default export), add one line at the end of `src/versions/index.ts`, run `npm run build`, commit, tag `v0.4`.

## Project layout

```
src/versions     game versions + registry
src/components   UI
src/data         cities, events, endings
src/engine       salary, stats, day loop
src/ai           narrative stubs (no API wired yet)
docs/            plan and notes
vault/           Obsidian vault: progress log and plan
public/          static assets
```

## Roadmap

1. **Core engine**: salary, stats, day loop.
2. **World and economy**: 8 cities with real data.
3. **AI events and story**.
4. **NPCs and relationships**.
5. **API and analytics**.

Hosting: Vercel. Database: Neon tables `runs`, `events`, `feedback` exist (see `docs/db-schema.sql`), but the game does not use them yet.

See [CLAUDE.md](CLAUDE.md) for project rules and [docs/plan-summary.md](docs/plan-summary.md) for the design plan.

