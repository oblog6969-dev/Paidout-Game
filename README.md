# Paidout Blueprint

> Everyone gets paid. Few make it out.

An AI-powered life survival sim for the browser. You move through real-world cities under money pressure and try to make it out.

## System Overview
Paidout is a React + Vite TypeScript single-page application paired with Vercel serverless HTTP endpoints (`api/`), shared backend validation/auth/database helpers (`server/`), and a Neon PostgreSQL schema (`docs/db-schema.sql`). Gameplay runs local-first in the browser using `localStorage` and, in production builds, asynchronously syncs anonymous runs, batched events, and feedback to `/api` via `src/sync/outbox.ts`.

### Run it
Requires Node 20+ (developed on Node 24) and npm.

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`). Other scripts: `npm run build`, `npm run preview`, `npm run typecheck`, `npm run lint`, `npm test`.

### Adding a new game version
Each game version lives in `src/versions/<id>/Game.tsx` and is listed in `src/versions/index.ts`. The last entry is the default (`v0.6`); in dev builds open another with `?v=v2`. Copy the latest version folder, give it its own save key and `VERSION` constant (keeping its `sync` calls), append one line to `src/versions/index.ts`, and verify with `npm run build`.

## Local Interface & Invariants
- Flat ESLint config covering `**/*.{ts,tsx,js}` and `**/*.test.ts`, enforcing `react-hooks/set-state-in-effect`, `react-hooks/refs`, and `react-hooks/purity` as `'error'` and ignoring legacy versions (`v2`, `v0.3`, `v0.4`), `dist`, `node_modules`, `_to_delete`, `.worktrees`, and `vault` `[eslint.config.js:export default]` `[eslint.config.js:ignores]` `[eslint.config.js:rules]`
- Neon project config disabling Neon Auth (`auth: false`), enabling AI Gateway (`aiGateway: true`), and setting `{ ttl: "7d" }` for newly created non-default branches `[neon.ts:export default]` `[neon.ts:branch]`
- Vite/Vitest config injecting compile-time globals `__APP_VERSION__` (from `package.json`) and `__BUILD_SHA__` (via `git rev-parse --short HEAD`, falling back to `'dev'`), proxying `/api/messages` and `/api/analytics` to `https://paidout.vercel.app` during dev, and excluding `.worktrees/**` and `_to_delete/**` from tests `[vite.config.ts:export default]` `[vite.config.ts:define]` `[vite.config.ts:server.proxy]` `[vite.config.ts:test.exclude]`

## Subdirectories & System Boundaries
- **API Endpoints (`api`)**: [./api/README.md](./api/README.md) — Vercel serverless endpoints (`/api/run`, `/api/event`, `/api/feedback`, `/api/support`, `/api/messages`, `/api/analytics`, `/api/cleanup`, `/api/stats`)
- **Database Schema (`docs`)**: [./docs/README.md](./docs/README.md) — PostgreSQL DDL (`docs/db-schema.sql`) defining `runs`, `events`, `feedback`, and `support_messages` tables and indexes, plus planning docs
- **Server Helpers (`server`)**: [./server/README.md](./server/README.md) — Neon client singleton (`db`), constant-time bearer auth (`requireAdmin`), HTTP POST pipeline/rate limiting (`handlePost`, `rateLimited`), and payload validators (`validate.ts`)
- **Frontend Application (`src`)**: [./src/README.md](./src/README.md) — SPA entry/routing, versioned game engines (`v2`–`v0.6`), admin dashboards, legal/support UI, background sync outbox, data tables, and engine/AI stubs

## Global Invariants
- Production builds require `DATABASE_URL` (server-only, never `VITE_`-prefixed) for Neon PostgreSQL access and `ADMIN_KEY` (`>= 20` chars) for `/api/analytics` and `/api/messages` bearer authentication `[server/db.ts:db]` `[server/admin.ts:requireAdmin]`
- Remote gameplay sync is enabled only in production (`import.meta.env.PROD`), uses an anonymous browser UUID (`lsg_player`), and excludes dev-flagged runs (`run.dev` or active dev overrides) `[src/main.tsx:startSync]` `[src/sync/outbox.ts:playerId]` `[src/versions/v0.6/Game.tsx:track]`
- Game state mutations inside `v0.3`–`v0.6` clamp all six stats to `[0, 100]`, floor money/AP at `0`, and advance seeded Mulberry32 PRNG state deterministically `[src/versions/v0.6/Game.tsx:applyFx]` `[src/versions/v0.6/Game.tsx:makeRng]`
- `src/versions/index.ts` derives `latest` from `versions[versions.length - 1]`, and `src/App.tsx` gates local `Admin` behind `DEV_TOOLS` while routing `/admin` to `AdminGate` `[src/versions/index.ts:latest]` `[src/App.tsx:App]`

## Global Side Effects
- Browser client persists saves, preferences, outbox queues, and error logs in `localStorage` (`lsg_*`, `paid_admin`), stores admin bearer keys in `sessionStorage` (`paid_admin_key`), synthesizes Web Audio ambient sound, and sends `POST`/`GET` requests to `/api/*` `[src/sync/outbox.ts:KEYS]` `[src/versions/v0.6/admin/adminApi.ts:rememberKey]` `[src/versions/v0.6/Game.tsx:useAmbient]`
- Serverless API routes read, insert, update, and delete rows across PostgreSQL tables `runs`, `events`, `feedback`, and `support_messages` (with 12-month retention cleanup via `/api/cleanup`) `[api/cleanup.ts:default.fetch]` `[docs/db-schema.sql:runs]`
- `vite.config.ts` synchronously executes `git rev-parse --short HEAD` at load time and proxies `/api/messages` and `/api/analytics` to `https://paidout.vercel.app` in dev mode `[vite.config.ts:execFileSync]` `[vite.config.ts:server.proxy]`

## System Verification
- Run: `npm test`

See [CLAUDE.md](CLAUDE.md) for project rules and [docs/plan-summary.md](docs/plan-summary.md) for the design plan.
