# API Endpoints (`api`)

## Overview
Vercel serverless HTTP endpoints exposing gameplay telemetry ingestion (`run`, `event`, `feedback`), public aggregate statistics (`stats`), support form ingestion (`support`), scheduled data retention cleanup (`cleanup`), and admin-authenticated analytics and inbox management (`analytics`, `messages`).

## Interface
- `GET /api/analytics` via `default.fetch(req: Request)` returning `{ started, finished, players, data: { lsg_runs, lsg_events, lsg_feedback } }`, `405` (`allow: GET`), or `500` `[api/analytics.ts:default.fetch]`
- `GET /api/cleanup` via `default.fetch(req: Request)` returning `{ ok: true }`, `405` (`allow: GET`), `429` (`retry-after: 60`), or `500` `[api/cleanup.ts:default.fetch]`
- `POST /api/event` via `default.fetch(req: Request)` delegating to `handlePost(req, parseEvents, ...)` `[api/event.ts:default.fetch]`
- `POST /api/feedback` via `default.fetch(req: Request)` delegating to `handlePost(req, parseFeedback, ...)` `[api/feedback.ts:default.fetch]`
- `GET / POST /api/messages` via `default.fetch(req: Request)` returning `{ messages, total, unread }` on `GET`, delegating to `handlePost(req, parseMarkRead, ...)` on `POST`, or returning `405` (`allow: GET, POST`) `[api/messages.ts:default.fetch]`
- `POST /api/run` via `default.fetch(req: Request)` delegating to `handlePost(req, parseRun, ...)` `[api/run.ts:default.fetch]`
- `GET /api/stats` via `default.fetch(req: Request)` returning `{ byVersion, byEnding }` with `cache-control: public, s-maxage=60`, `405` (`allow: GET`), `429` (`retry-after: 60`), or `500` `[api/stats.ts:default.fetch]`
- `POST /api/support` via `default.fetch(req: Request)` delegating to `handlePost(req, parseSupport, ...)` or returning `429` (`retry-after: 600`) `[api/support.ts:default.fetch]`

## Invariants
- Admin authentication via `requireAdmin(req)` is enforced before method handling on `/api/analytics` and `/api/messages` `[api/analytics.ts:default.fetch]` `[api/messages.ts:default.fetch]`
- `/api/analytics` caps results at `MAX_RUNS = 1_000`, `MAX_EVENTS = 5_000`, and `MAX_FEEDBACK = 200`, includes only finished runs (`ended_at IS NOT NULL`) in `lsg_runs` and synthesized `run_end` events, and maps feedback `rating >= 4` to `'up'` and `<= 2` to `'down'` `[api/analytics.ts:MAX_RUNS]` `[api/analytics.ts:MAX_EVENTS]` `[api/analytics.ts:MAX_FEEDBACK]` `[api/analytics.ts:default.fetch]`
- `/api/cleanup` rate-limits to `5` requests per `60_000` ms under scope `'cleanup'` and deletes `feedback` and `runs` older than `now() - interval '12 months' + interval '1 day'` `[api/cleanup.ts:default.fetch]`
- `/api/event` inserts only when `(id, player_id)` exists in `runs` and existing run event count is `< MAX_EVENTS_PER_RUN` (`2_000`), deduplicating `(run_id, seq)` via `ON CONFLICT DO NOTHING` `[api/event.ts:MAX_EVENTS_PER_RUN]` `[api/event.ts:default.fetch]`
- `/api/feedback` enforces `< MAX_FEEDBACK_PER_HOUR` (`10`) per `player_id` in the past hour and links `run_id` only when the run matches both `runId` and `playerId` `[api/feedback.ts:MAX_FEEDBACK_PER_HOUR]` `[api/feedback.ts:default.fetch]`
- `/api/messages` returns at most `PAGE = 200` messages ordered by `created_at DESC, id DESC`; `POST` preserves existing `read_at` via `coalesce(read_at, now())` when `read` is `true` and sets `NULL` otherwise `[api/messages.ts:PAGE]` `[api/messages.ts:default.fetch]`
- `/api/run` enforces `< MAX_NEW_RUNS_PER_HOUR` (`30`) per `player_id` for new runs and only updates an existing row on conflict when `runs.player_id = EXCLUDED.player_id AND runs.ended_at IS NULL AND EXCLUDED.ended_at IS NOT NULL` `[api/run.ts:MAX_NEW_RUNS_PER_HOUR]` `[api/run.ts:default.fetch]`
- `/api/stats` applies `rateLimited(req)` and filters `byEnding` to finished runs (`ended_at IS NOT NULL`) `[api/stats.ts:default.fetch]`
- `/api/support` enforces per-IP `rateLimited(req, MAX_PER_IP = 5, TEN_MINUTES = 600_000, 'support')`, skips DB insertion when `m.spam` is truthy, and enforces hourly DB caps `< MAX_PER_EMAIL` (`3`, case-insensitive) and `< MAX_TOTAL` (`60`) `[api/support.ts:MAX_PER_IP]` `[api/support.ts:TEN_MINUTES]` `[api/support.ts:MAX_PER_EMAIL]` `[api/support.ts:MAX_TOTAL]` `[api/support.ts:default.fetch]`

## Side Effects
- Reads and writes PostgreSQL tables `runs`, `events`, `feedback`, and `support_messages` via `db()` `[api/run.ts:default.fetch]` `[api/event.ts:default.fetch]` `[api/feedback.ts:default.fetch]` `[api/support.ts:default.fetch]` `[api/messages.ts:default.fetch]` `[api/analytics.ts:default.fetch]` `[api/stats.ts:default.fetch]`
- Deletes expired rows from `feedback` and `runs` (cascading to `events`) inside `sql.transaction(...)` and logs deletion counts via `console.log` `[api/cleanup.ts:default.fetch]`
- Logs handler errors via `console.error` on failure `[api/analytics.ts:default.fetch]` `[api/cleanup.ts:default.fetch]` `[api/messages.ts:default.fetch]` `[api/stats.ts:default.fetch]`

## Verification
- Run: `npm test`
