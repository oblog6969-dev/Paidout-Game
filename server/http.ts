// Shared helpers for the /api functions: JSON replies, body reading, rate limiting.
import { LIMITS, type Parsed } from './validate.js'

export const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } })

// Basic per-IP limit. It lives in one function instance's memory, so it is a soft
// limit; the per-player caps in the SQL are the hard ones.
const hits = new Map<string, { n: number; reset: number }>()
export function rateLimited(req: Request, max = 60, windowMs = 60_000, scope = 'all', now = Date.now()): boolean {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  const id = `${scope} ${ip}` // each scope counts on its own
  const h = hits.get(id)
  if (!h || h.reset <= now) {
    if (hits.size > 5_000) hits.clear()
    hits.set(id, { n: 1, reset: now + windowMs })
    return false
  }
  h.n += 1
  return h.n > max
}

/** Handles a JSON POST: method, rate limit, size, parse, then calls write. */
export async function handlePost<T>(
  req: Request,
  parse: (b: unknown) => Parsed<T>,
  write: (input: T) => Promise<boolean>,
): Promise<Response> {
  if (req.method !== 'POST') return json(405, { error: 'use POST' }, { allow: 'POST' })
  if (!req.headers.get('content-type')?.includes('application/json')) return json(415, { error: 'send JSON' })
  if (rateLimited(req)) return json(429, { error: 'too many requests' }, { 'retry-after': '60' })
  const text = await req.text()
  if (text.length > LIMITS.bodyBytes) return json(413, { error: 'body too large' })
  let body: unknown
  try { body = JSON.parse(text) } catch { return json(400, { error: 'invalid JSON' }) }
  const parsed = parse(body)
  if (!parsed.ok) return json(400, { error: parsed.error })
  try {
    const stored = await write(parsed.value)
    return json(stored ? 201 : 202, { ok: true, stored })
  } catch (err) {
    console.error('api write failed', err)
    return json(500, { error: 'server error' })
  }
}
