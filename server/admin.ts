// Admin check for /api endpoints that return personal data.
import { json, rateLimited } from './http.js'

declare const process: { env: Record<string, string | undefined> }

const MIN_KEY = 20

const digest = async (s: string) =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))

/** Compares hashes in full, so the time taken does not reveal the key. */
async function sameKey(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([digest(a), digest(b)])
  let diff = 0
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i]
  return diff === 0
}

/** Returns an error reply, or null if the request carries the right ADMIN_KEY. */
export async function requireAdmin(req: Request): Promise<Response | null> {
  if (rateLimited(req, 60, 60_000, 'admin')) return json(429, { error: 'too many requests' }, { 'retry-after': '60' })
  const key = process.env.ADMIN_KEY
  // No key, or a short one: stay closed.
  if (!key || key.length < MIN_KEY) return json(503, { error: `ADMIN_KEY is not set, or is under ${MIN_KEY} characters` })
  const sent = req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1] ?? ''
  return (await sameKey(sent, key)) ? null : json(401, { error: 'wrong admin key' })
}
