# Paidout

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

**Add a new version:** copy the latest version folder to `src/versions/<id>/`, give it its own save key and `VERSION` constant (keep its `sync` calls so it sends data to `/api`), add one line at the end of `src/versions/index.ts`, run `npm run build`, commit, tag it. The latest is `v0.6`.

## Project layout

```
src/versions     game versions + registry
src/components   UI
src/data         cities, events, endings
src/engine       salary, stats, day loop
src/ai           narrative stubs (no AI wired yet)
src/sync         background sync of runs, events, feedback to /api
api/             Vercel functions: run, event, feedback, stats
server/          shared API code: input checks, rate limits, Neon client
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

Hosting: Vercel. Database: Neon tables `runs`, `events`, `feedback`, `support_messages` (see `docs/db-schema.sql`).

## API

The game saves to localStorage first. In production builds it also sends a copy to `/api` in the background, and retries if a send fails. Players are anonymous: a random id in `lsg_player`.

| Endpoint | What it does |
|---|---|
| `POST /api/run` | Create a run, or record how it ended |
| `POST /api/event` | Store up to 50 game events for one run |
| `POST /api/feedback` | Store a rating (1 to 5) and/or a comment |
| `POST /api/support` | Store a message from the `/support` form |
| `GET /api/messages` | Admin: support messages, newest first |
| `GET /api/analytics` | Admin: recent runs, events and feedback for the dashboard |
| `POST /api/messages` | Admin: mark a message as read or unread |
| `GET /api/cleanup` | Daily job: delete runs, events and feedback older than 12 months |
| `GET /api/stats` | Run totals per version and per ending |

Needs `DATABASE_URL` in Vercel (Production: Neon branch `production`; Preview: Neon branch `preview`). It is server only: never give it a `VITE_` prefix. A new game version sends data only if its `Game.tsx` calls `sync` from `src/sync/outbox.ts`.

The admin endpoints need `ADMIN_KEY` in Vercel (20+ characters) and an `Authorization: Bearer <key>` header. The dashboard is at `/admin` on the live site and asks for that key. Stats and Messages show live data; Controls, Data and Simulator only affect your own browser. The local version is still at `/?dev=1` with `npm run dev`.

See [CLAUDE.md](CLAUDE.md) for project rules and [docs/plan-summary.md](docs/plan-summary.md) for the design plan.

