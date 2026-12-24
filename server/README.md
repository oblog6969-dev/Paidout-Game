# Server Helpers (`server`)

## Overview
Shared backend utilities for Vercel API routes: Neon PostgreSQL client initialization, bearer-token admin authentication, JSON HTTP response and POST pipeline helpers, in-memory per-instance rate limiting, and strict payload validation.

## Interface
- `requireAdmin(req: Request): Promise<Response | null>` `[server/admin.ts:requireAdmin]`
- `db(): NeonQueryFunction<false, false>` `[server/db.ts:db]`
- `json(status: number, body: unknown, headers?: Record<string, string>): Response` `[server/http.ts:json]`
- `rateLimited(req: Request, max?: number, windowMs?: number, scope?: string, now?: number): boolean` `[server/http.ts:rateLimited]`
- `handlePost<T>(req: Request, parse: (b: unknown) => Parsed<T>, write: (input: T) => Promise<boolean>): Promise<Response>` `[server/http.ts:handlePost]`
- `LIMITS`, `Parsed<T>`, `RunInput`, `EventItem`, `EventsInput`, `FeedbackInput`, `SupportInput` `[server/validate.ts:LIMITS]` `[server/validate.ts:Parsed]` `[server/validate.ts:RunInput]` `[server/validate.ts:EventItem]` `[server/validate.ts:EventsInput]` `[server/validate.ts:FeedbackInput]` `[server/validate.ts:SupportInput]`
- `parseRun(b: unknown)`, `parseEvents(b: unknown)`, `parseFeedback(b: unknown)`, `parseSupport(b: unknown)`, `parseMarkRead(b: unknown)` `[server/validate.ts:parseRun]` `[server/validate.ts:parseEvents]` `[server/validate.ts:parseFeedback]` `[server/validate.ts:parseSupport]` `[server/validate.ts:parseMarkRead]`

## Invariants
- `requireAdmin` enforces `rateLimited(req, 60, 60_000, 'admin')` (`429`, `retry-after: 60`), fails closed with `503` if `process.env.ADMIN_KEY` is missing or shorter than `MIN_KEY` (`20`), and compares SHA-256 digests of the `Authorization: Bearer <token>` header in constant time (`401` on mismatch) `[server/admin.ts:MIN_KEY]` `[server/admin.ts:sameKey]` `[server/admin.ts:requireAdmin]`
- `db()` throws `Error('DATABASE_URL is not set')` when `process.env.DATABASE_URL` is unset and caches the Neon client in module-level `sql` `[server/db.ts:db]` `[server/db.ts:sql]`
- `json` always sets `cache-control: 'no-store'` unless overridden by caller headers `[server/http.ts:json]`
- `rateLimited` tracks counts per `${scope} ${ip}` (first trimmed `x-forwarded-for` entry or `'unknown'`), clears `hits` when `hits.size > 5_000` on new window entry, and returns `true` iff `count > max` `[server/http.ts:rateLimited]` `[server/http.ts:hits]`
- `handlePost` validates in strict order: `POST` method (`405`), `application/json` content-type (`415`), `rateLimited` (`429`), body length `<= LIMITS.bodyBytes` (`413`), `JSON.parse` (`400`), `parse(body).ok` (`400`), then returns `201` if `write` returns `true`, `202` if `false`, or `500` on error `[server/http.ts:handlePost]`
- `parseRun`, `parseEvents`, `parseFeedback`, `parseSupport`, and `parseMarkRead` enforce `LIMITS` (`bodyBytes: 32_000`, `dataChars: 1_000`, `stateChars: 4_000`, `message: 2_000`, `name: 100`, `email: 254`, `eventsPerBatch: 50`, `maxDay: 365`, `maxSeq: 100_000`), UUID/slug/email formats, no NUL bytes in support fields, and honeypot spam detection on `website` `[server/validate.ts:LIMITS]` `[server/validate.ts:parseRun]` `[server/validate.ts:parseEvents]` `[server/validate.ts:parseFeedback]` `[server/validate.ts:parseSupport]` `[server/validate.ts:parseMarkRead]`

## Side Effects
- Reads `process.env.ADMIN_KEY` and `process.env.DATABASE_URL` `[server/admin.ts:requireAdmin]` `[server/db.ts:db]`
- Mutates module-level singleton `sql` and in-memory rate-limit map `hits` `[server/db.ts:sql]` `[server/http.ts:hits]`
- Consumes `req.text()`, invokes caller-supplied `write`, and logs write failures via `console.error('api write failed', err)` `[server/http.ts:handlePost]`

## Verification
- Run: `npm test`
