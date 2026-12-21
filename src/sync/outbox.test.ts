import { beforeEach, describe, expect, it, vi } from 'vitest'
import { _test, flush, nextRequest, sync } from './outbox'

const runId = '3f2b8c1e-9d4a-4b7e-8c21-0a1b2c3d4e5f'

beforeEach(() => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  })
  _test.setEnabled(false)
})

const queue = () => JSON.parse(localStorage.getItem('lsg_outbox') || '[]')

describe('outbox', () => {
  it('batches events of one run and numbers them', () => {
    sync.runStart({ id: runId, version: 'v0.5', city: 'oslo' })
    expect(queue()).toEqual([]) // disabled: nothing queued
    _test.setEnabled(true)
    vi.stubGlobal('fetch', () => new Promise(() => {})) // hold the first send
    sync.runStart({ id: runId, version: 'v0.5', city: 'oslo' })
    sync.event(runId, { day: 1, type: 'ACT', choice: 'work' })
    sync.event(runId, { day: 1, type: 'CHOOSE', choice: 2, data: { big: 'x'.repeat(2000) } })
    const q = queue()
    expect(q.map((i: { path: string }) => i.path)).toEqual(['/api/run', '/api/event', '/api/event'])
    const batch = nextRequest(q.slice(1))!
    expect(batch.count).toBe(2)
    expect(batch.body.events).toEqual([
      { seq: 0, day: 1, type: 'ACT', choice: 'work', data: {} },
      { seq: 1, day: 1, type: 'CHOOSE', choice: '2', data: {} },
    ])
  })

  it('keeps items on network errors and drops rejected ones', async () => {
    _test.setEnabled(true)
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')))
    sync.feedback({ rating: 5, message: null })
    await flush(() => Promise.reject(new Error('offline')))
    expect(queue()).toHaveLength(1)
    _test.setEnabled(true)
    await flush(async () => new Response('{}', { status: 400 }))
    expect(queue()).toHaveLength(0)
  })
})
