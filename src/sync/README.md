# Background Sync Outbox (`src/sync`)

## Overview
LocalStorage-backed telemetry outbox that queues gameplay runs, batched events, and player feedback in the browser and flushes them asynchronously to `/api/run`, `/api/event`, and `/api/feedback` with retry backoff.

## Interface
- `playerId(): string | null` — returns or creates an anonymous browser UUID persisted in `localStorage`, or `null` if `crypto.randomUUID` is unavailable `[src/sync/outbox.ts:playerId]`
- `nextRequest(q: Item[]): { path: string; body: Body; count: number } | null` — returns the next request or merges up to `MAX_BATCH` consecutive `/api/event` items with the same `runId` `[src/sync/outbox.ts:nextRequest]`
- `flush(send?: typeof fetch): Promise<void>` — sequentially POSTs queued requests with `keepalive: true` `[src/sync/outbox.ts:flush]`
- `startSync(on: boolean): void` — toggles sync, registers a `window` `'online'` listener when enabled, and triggers an immediate `flush()` `[src/sync/outbox.ts:startSync]`
- `sync.runStart(r)`, `sync.runEnd(r)`, `sync.event(runId, e)`, `sync.feedback(f)` — enqueue validated run, event, and feedback payloads `[src/sync/outbox.ts:sync]`
- `_test.setEnabled(v: boolean): void` — test helper resetting `enabled`, `busy`, and `fails` `[src/sync/outbox.ts:_test]`

## Invariants
- `playerId` must match UUID format; missing or invalid stored values are regenerated via `globalThis.crypto?.randomUUID?.()` `[src/sync/outbox.ts:playerId]`
- Outbox queue (`lsg_outbox`) is capped at `MAX_ITEMS` (`500`) most recent items via `slice(-MAX_ITEMS)` `[src/sync/outbox.ts:push]`
- Per-run event sequence counter (`lsg_seq`) increments monotonically from `0` per `runId` and keeps only the last `5` `runId`s `[src/sync/outbox.ts:nextSeq]`
- Event batching merges only consecutive `/api/event` items sharing `body.runId`, up to `MAX_BATCH` (`50`) items `[src/sync/outbox.ts:nextRequest]`
- `push` no-ops when `!enabled` or `playerId()` is `null`, and always injects `playerId` into queued payloads `[src/sync/outbox.ts:push]`
- `flush` enforces single-flight execution via `busy`; dequeues on `2xx` or non-`429` `4xx`, and retains with backoff `RETRY_MS` (`[30000, 120000, 600000]`) on thrown errors, `429`, or `>= 500` `[src/sync/outbox.ts:flush]`
- `sync.runStart`, `sync.runEnd`, and `sync.event` drop calls with non-UUID run IDs; `sync.feedback` coerces invalid `runId` to `null`; `sync.event` drops non-SLUG `type`, coerces non-integer `day` to `0`, coerces non-SLUG `choice` to `null`, and replaces `data` with `{}` when serialized length `> 900` `[src/sync/outbox.ts:okId]` `[src/sync/outbox.ts:sync]`

## Side Effects
- Reads and writes `localStorage` keys `'lsg_player'`, `'lsg_outbox'`, and `'lsg_seq'` `[src/sync/outbox.ts:KEYS]`
- Sends HTTP `POST` requests (`content-type: application/json`, `keepalive: true`) to `/api/run`, `/api/event`, and `/api/feedback` `[src/sync/outbox.ts:flush]`
- Schedules and clears retry timers via `setTimeout`/`clearTimeout`, attaches a `window` `'online'` listener, and mutates module-level state (`enabled`, `busy`, `fails`, `timer`) `[src/sync/outbox.ts:retryLater]` `[src/sync/outbox.ts:startSync]`

## Verification
- Run: `npm test`
