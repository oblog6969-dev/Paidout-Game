import { afterEach, describe, expect, it, vi } from 'vitest'

const sql = vi.hoisted(() => vi.fn())
vi.mock('./db.js', () => ({ db: () => sql }))

import analytics from '../api/analytics.js'
import messages from '../api/messages.js'
import support from '../api/support.js'
import { parseMarkRead, parseSupport } from './validate.js'

const good = { name: 'Ada', email: 'ada@example.com', message: 'Hello', website: '' }
const KEY = 'k'.repeat(24)
let ip = 0
const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`https://x.test${path}`, {
    method: 'POST', body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.0.0.${++ip}`, ...headers },
  })

afterEach(() => { sql.mockReset(); vi.unstubAllEnvs() })

describe('parseSupport', () => {
  it('trims and accepts a full message', () => {
    expect(parseSupport({ ...good, name: ' Ada\n L ' })).toEqual({
      ok: true, value: { name: 'Ada L', email: good.email, message: 'Hello', spam: false },
    })
  })
  it('rejects missing, blank, long and invalid fields', () => {
    for (const bad of [{ name: ' ' }, { message: undefined }, { email: 'nope' }, { email: 'a b@c.d' },
      { name: 'a'.repeat(101) }, { message: 'a'.repeat(2001) }, { message: 'a\0b' }])
      expect(parseSupport({ ...good, ...bad }).ok).toBe(false)
  })
})

describe('parseMarkRead', () => {
  it('needs a numeric id and a boolean', () => {
    expect(parseMarkRead({ id: '12', read: true }).ok).toBe(true)
    expect(parseMarkRead({ id: '1;', read: true }).ok).toBe(false)
    expect(parseMarkRead({ id: '1', read: 'yes' }).ok).toBe(false)
  })
})

describe('POST /api/support', () => {
  it('stores a message, and says when a cap stopped it', async () => {
    sql.mockResolvedValueOnce([{ id: 1 }]).mockResolvedValueOnce([])
    const a = await support.fetch(post('/api/support', good))
    expect([a.status, await a.json()]).toEqual([201, { ok: true, stored: true }])
    const b = await support.fetch(post('/api/support', good))
    expect([b.status, await b.json()]).toEqual([202, { ok: true, stored: false }])
  })
  it('stores nothing when the hidden field is filled in', async () => {
    expect((await support.fetch(post('/api/support', { ...good, website: 'x' }))).status).toBe(201)
    expect(sql).not.toHaveBeenCalled()
  })
  it('limits one address to 5 messages', async () => {
    sql.mockResolvedValue([{ id: 1 }])
    const codes = []
    for (let i = 0; i < 6; i++) codes.push((await support.fetch(post('/api/support', good, { 'x-forwarded-for': '9.9.9.9' }))).status)
    expect(codes).toEqual([201, 201, 201, 201, 201, 429])
  })
})

describe('/api/messages', () => {
  const get = (key?: string) => messages.fetch(new Request('https://x.test/api/messages', { headers: key ? { authorization: `Bearer ${key}` } : {} }))
  it('stays closed without a strong key set, or with a wrong key', async () => {
    vi.stubEnv('ADMIN_KEY', '')
    expect((await get(KEY)).status).toBe(503)
    vi.stubEnv('ADMIN_KEY', 'short')
    expect((await get('short')).status).toBe(503)
    vi.stubEnv('ADMIN_KEY', KEY)
    expect((await get()).status).toBe(401)
    expect((await get('wrong')).status).toBe(401)
    expect((await messages.fetch(post('/api/messages', { id: '1', read: true }))).status).toBe(401)
    expect(sql).not.toHaveBeenCalled()
  })
  it('lists and marks messages with the right key', async () => {
    vi.stubEnv('ADMIN_KEY', KEY)
    sql.mockResolvedValueOnce([{ id: '2' }]).mockResolvedValueOnce([{ total: 1, unread: 1 }]).mockResolvedValueOnce([{ id: 2 }])
    const res = await get(KEY)
    expect([res.status, await res.json()]).toEqual([200, { messages: [{ id: '2' }], total: 1, unread: 1 }])
    expect((await messages.fetch(post('/api/messages', { id: '2', read: true }, { authorization: `Bearer ${KEY}` }))).status).toBe(201)
  })
})

describe('GET /api/analytics', () => {
  const get = (key?: string) => analytics.fetch(new Request('https://x.test/api/analytics', { headers: key ? { authorization: `Bearer ${key}` } : {} }))
  it('needs the admin key', async () => {
    vi.stubEnv('ADMIN_KEY', KEY)
    expect((await get()).status).toBe(401)
    expect(sql).not.toHaveBeenCalled()
  })
  it('returns records in the local shape', async () => {
    vi.stubEnv('ADMIN_KEY', KEY)
    sql.mockResolvedValueOnce([{ started: 2, finished: 1, players: 1 }]).mockResolvedValueOnce([{ city: 'oslo' }]).mockResolvedValueOnce([]).mockResolvedValueOnce([])
    expect(await (await get(KEY)).json()).toEqual({
      started: 2, finished: 1, players: 1, data: { lsg_runs: [{ city: 'oslo' }], lsg_events: [], lsg_feedback: [] },
    })
  })
})
