import { describe, expect, it } from 'vitest'
import { parseEvents, parseFeedback, parseRun } from './validate.js'

const id = '3f2b8c1e-9d4a-4b7e-8c21-0a1b2c3d4e5f'
const pid = '7e6d5c4b-3a29-4180-9f7e-6d5c4b3a2918'

describe('parseRun', () => {
  it('accepts a new run', () => {
    const r = parseRun({ id, playerId: pid, version: 'v0.5', city: 'oslo' })
    expect(r).toEqual({ ok: true, value: { id, playerId: pid, version: 'v0.5', city: 'oslo', ended: false, day: null, ending: null, state: '{}' } })
  })
  it('needs day and ending when ended', () => {
    expect(parseRun({ id, playerId: pid, version: 'v0.5', city: 'oslo', ended: true }).ok).toBe(false)
    expect(parseRun({ id, playerId: pid, version: 'v0.5', city: 'oslo', ended: true, day: 30, ending: 'escaped' }).ok).toBe(true)
  })
  it('rejects bad ids, odd text and large state', () => {
    expect(parseRun({ id: 'legacy-x-1', playerId: pid, version: 'v0.5', city: 'oslo' }).ok).toBe(false)
    expect(parseRun({ id, playerId: pid, version: 'v0.5', city: "o'; drop" }).ok).toBe(false)
    expect(parseRun({ id, playerId: pid, version: 'v0.5', city: 'oslo', state: { x: 'a'.repeat(5000) } }).ok).toBe(false)
  })
})

describe('parseEvents', () => {
  const ev = { seq: 0, day: 1, type: 'ACT', choice: 'work', data: { ok: true } }
  it('accepts a batch', () => {
    const r = parseEvents({ runId: id, playerId: pid, events: [ev, { ...ev, seq: 1, choice: null }] })
    expect(r.ok && r.value.events).toEqual([ev, { ...ev, seq: 1, choice: null }])
  })
  it('rejects empty, oversized and bad events', () => {
    expect(parseEvents({ runId: id, playerId: pid, events: [] }).ok).toBe(false)
    expect(parseEvents({ runId: id, playerId: pid, events: Array(51).fill(ev) }).ok).toBe(false)
    expect(parseEvents({ runId: id, playerId: pid, events: [{ ...ev, seq: -1 }] }).ok).toBe(false)
    expect(parseEvents({ runId: id, playerId: pid, events: [{ ...ev, data: [1] }] }).ok).toBe(false)
  })
})

describe('parseFeedback', () => {
  it('accepts a rating or a message', () => {
    expect(parseFeedback({ playerId: pid, rating: 5 }).ok).toBe(true)
    expect(parseFeedback({ playerId: pid, message: ' fun ' })).toEqual({ ok: true, value: { playerId: pid, runId: null, rating: null, message: 'fun' } })
  })
  it('rejects empty, out of range and long feedback', () => {
    expect(parseFeedback({ playerId: pid }).ok).toBe(false)
    expect(parseFeedback({ playerId: pid, rating: 6 }).ok).toBe(false)
    expect(parseFeedback({ playerId: pid, message: 'a'.repeat(2001) }).ok).toBe(false)
  })
})
