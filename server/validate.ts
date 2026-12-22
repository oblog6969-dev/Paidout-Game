// Input checks for the /api endpoints. Pure functions, no I/O.

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export const LIMITS = {
  bodyBytes: 32_000, // whole request
  dataChars: 1_000, // one event's extra data, as JSON
  stateChars: 4_000, // a run's final state, as JSON
  message: 2_000, // feedback and support text (matches the DB check)
  name: 100, // support form (matches the DB check)
  email: 254,
  eventsPerBatch: 50,
  maxDay: 365,
  maxSeq: 100_000,
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SLUG = /^[A-Za-z0-9._-]{1,40}$/

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v)
const isSlug = (v: unknown): v is string => typeof v === 'string' && SLUG.test(v)
const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
const fail = (error: string): { ok: false; error: string } => ({ ok: false, error })

/** Returns the JSON text of v if it is a plain object within max chars, else null. */
function jsonWithin(v: unknown, max: number): string | null {
  if (v === undefined) return '{}'
  if (!isObj(v)) return null
  const s = JSON.stringify(v)
  return s.length <= max ? s : null
}

export interface RunInput {
  id: string
  playerId: string
  version: string
  city: string
  ended: boolean
  day: number | null
  ending: string | null
  state: string
}

export function parseRun(b: unknown): Parsed<RunInput> {
  if (!isObj(b)) return fail('body must be an object')
  if (!isUuid(b.id)) return fail('id must be a uuid')
  if (!isUuid(b.playerId)) return fail('playerId must be a uuid')
  if (!isSlug(b.version)) return fail('version is invalid')
  if (!isSlug(b.city)) return fail('city is invalid')
  const ended = b.ended === true
  if (ended && !isInt(b.day, 0, LIMITS.maxDay)) return fail('day is invalid')
  if (ended && !isSlug(b.ending)) return fail('ending is invalid')
  const state = jsonWithin(b.state, LIMITS.stateChars)
  if (state === null) return fail('state is invalid or too long')
  return {
    ok: true,
    value: {
      id: b.id, playerId: b.playerId, version: b.version, city: b.city, ended,
      day: ended ? (b.day as number) : null, ending: ended ? (b.ending as string) : null, state,
    },
  }
}

export interface EventItem { seq: number; day: number; type: string; choice: string | null; data: unknown }
export interface EventsInput { runId: string; playerId: string; events: EventItem[] }

export function parseEvents(b: unknown): Parsed<EventsInput> {
  if (!isObj(b)) return fail('body must be an object')
  if (!isUuid(b.runId)) return fail('runId must be a uuid')
  if (!isUuid(b.playerId)) return fail('playerId must be a uuid')
  if (!Array.isArray(b.events) || b.events.length < 1 || b.events.length > LIMITS.eventsPerBatch)
    return fail(`events must be a list of 1 to ${LIMITS.eventsPerBatch}`)
  const events: EventItem[] = []
  for (const e of b.events) {
    if (!isObj(e)) return fail('event must be an object')
    if (!isInt(e.seq, 0, LIMITS.maxSeq)) return fail('seq is invalid')
    if (!isInt(e.day, 0, LIMITS.maxDay)) return fail('day is invalid')
    if (!isSlug(e.type)) return fail('type is invalid')
    if (e.choice != null && !isSlug(e.choice)) return fail('choice is invalid')
    const data = jsonWithin(e.data, LIMITS.dataChars)
    if (data === null) return fail('data is invalid or too long')
    events.push({ seq: e.seq, day: e.day, type: e.type, choice: (e.choice as string) ?? null, data: JSON.parse(data) })
  }
  return { ok: true, value: { runId: b.runId, playerId: b.playerId, events } }
}

export interface FeedbackInput { playerId: string; runId: string | null; rating: number | null; message: string | null }

export function parseFeedback(b: unknown): Parsed<FeedbackInput> {
  if (!isObj(b)) return fail('body must be an object')
  if (!isUuid(b.playerId)) return fail('playerId must be a uuid')
  if (b.runId != null && !isUuid(b.runId)) return fail('runId must be a uuid')
  if (b.rating != null && !isInt(b.rating, 1, 5)) return fail('rating must be 1 to 5')
  if (b.message != null && typeof b.message !== 'string') return fail('message must be text')
  const message = typeof b.message === 'string' ? b.message.trim() : ''
  if (message.length > LIMITS.message) return fail('message is too long')
  if (b.rating == null && !message) return fail('send a rating or a message')
  return {
    ok: true,
    value: { playerId: b.playerId, runId: (b.runId as string) ?? null, rating: (b.rating as number) ?? null, message: message || null },
  }
}

export interface SupportInput { name: string; email: string; message: string; spam: boolean }

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/

export function parseSupport(b: unknown): Parsed<SupportInput> {
  if (!isObj(b)) return fail('body must be an object')
  const { name, email, message } = b
  if (typeof name !== 'string' || typeof email !== 'string' || typeof message !== 'string')
    return fail('name, email and message are required')
  // Postgres text cannot hold a NUL character.
  if ([name, email, message].some((s) => s.includes('\0'))) return fail('text is invalid')
  const v = { name: name.trim().replace(/\s+/g, ' '), email: email.trim(), message: message.trim() }
  if (!v.name || !v.email || !v.message) return fail('name, email and message are required')
  if (v.name.length > LIMITS.name) return fail('name is too long')
  if (v.email.length > LIMITS.email || !EMAIL.test(v.email)) return fail('email is invalid')
  if (v.message.length > LIMITS.message) return fail('message is too long')
  // `website` is a hidden field: people leave it empty, simple bots fill it in.
  return { ok: true, value: { ...v, spam: b.website != null && b.website !== '' } }
}

export function parseMarkRead(b: unknown): Parsed<{ id: string; read: boolean }> {
  if (!isObj(b)) return fail('body must be an object')
  if (typeof b.id !== 'string' || !/^\d{1,18}$/.test(b.id)) return fail('id is invalid')
  if (typeof b.read !== 'boolean') return fail('read must be true or false')
  return { ok: true, value: { id: b.id, read: b.read } }
}
