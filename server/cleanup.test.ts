import { afterEach, describe, expect, it, vi } from 'vitest'

const sql = vi.hoisted(() => Object.assign(vi.fn((s: TemplateStringsArray) => s.join('?')), { transaction: vi.fn() }))
vi.mock('./db.js', () => ({ db: () => sql }))

import config from '../vercel.json' with { type: 'json' }
import cleanup from '../api/cleanup.js'

const call = (method = 'GET') => cleanup.fetch(new Request('https://x.test/api/cleanup', { method }))
afterEach(() => { vi.clearAllMocks() })

describe('GET /api/cleanup', () => {
  it('deletes only old feedback and runs, and returns no data', async () => {
    sql.transaction.mockResolvedValue([[{ id: 1 }], [{ id: 'a' }]])
    const res = await call()
    expect([res.status, await res.json()]).toEqual([200, { ok: true }])
    const queries = sql.transaction.mock.calls[0][0] as string[]
    expect(queries).toHaveLength(2)
    expect(queries[0]).toMatch(/^DELETE FROM feedback WHERE created_at < now\(\) - interval '12 months'/)
    expect(queries[1]).toMatch(/^DELETE FROM runs WHERE started_at < now\(\) - interval '12 months'/)
  })
  it('rejects other methods and reports a database error', async () => {
    expect((await call('POST')).status).toBe(405)
    expect(sql.transaction).not.toHaveBeenCalled()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    sql.transaction.mockRejectedValue(new Error('down'))
    expect((await call()).status).toBe(500)
  })
  it('is scheduled once a day', () => {
    expect(config.schedules.cleanup).toEqual({ path: '/api/cleanup', schedule: '0 4 * * *', requestMethod: 'GET' })
  })
})
