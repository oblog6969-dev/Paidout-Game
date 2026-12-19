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

## Project layout

```
src/components   UI
src/data         cities, events, endings
src/engine       salary, stats, day loop
src/ai           narrative stubs (no API wired yet)
docs/            plan and notes
public/          static assets
```

## Roadmap

1. **Core engine**: salary, stats, day loop.
2. **World and economy**: 8 cities with real data.
3. **AI events and story**.
4. **NPCs and relationships**.
5. **API and analytics**.

Later: Neon database and Vercel hosting (not set up yet).

See [CLAUDE.md](CLAUDE.md) for project rules and [docs/plan-summary.md](docs/plan-summary.md) for the design plan.
