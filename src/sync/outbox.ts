// Background sync to /api. localStorage stays the main save: this only copies
// runs, events and feedback to the server. If a send fails, the game keeps
// going and the item is retried later.

type Body = Record<string, unknown>
interface Item { path: string; body: Body }

const KEYS = { player: 'lsg_player', outbox: 'lsg_outbox', seq: 'lsg_seq' }
const MAX_ITEMS = 500
const MAX_BATCH = 50
const RETRY_MS = [30_000, 120_000, 600_000]

const read = <T>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch { return d } }
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* full or blocked */ } }
const uuid = () => globalThis.crypto?.randomUUID?.() ?? null
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

let enabled = false
let busy = false
let fails = 0
let timer: ReturnType<typeof setTimeout> | null = null

/** Random anonymous id for this browser. No account, no personal data. */
export function playerId(): string | null {
  let id = read<string | null>(KEYS.player, null)
  if (!id || !UUID.test(id)) { id = uuid(); if (id) write(KEYS.player, id) }
  return id
}

function nextSeq(runId: string): number {
  const m = read<Record<string, number>>(KEYS.seq, {})
  const n = (m[runId] ?? -1) + 1
  const keep = Object.fromEntries(Object.entries({ ...m, [runId]: n }).slice(-5))
  write(KEYS.seq, keep)
  return n
}

function push(path: string, body: Body) {
  const pid = playerId()
  if (!enabled || !pid) return
  const q = read<Item[]>(KEYS.outbox, [])
  q.push({ path, body: { ...body, playerId: pid } })
  write(KEYS.outbox, q.slice(-MAX_ITEMS))
  void flush()
}

/** Takes the next request: one item, or up to MAX_BATCH events of the same run merged. */
export function nextRequest(q: Item[]): { path: string; body: Body; count: number } | null {
  const first = q[0]
  if (!first) return null
  if (first.path !== '/api/event') return { ...first, count: 1 }
  const events: unknown[] = []
  let i = 0
  while (i < q.length && i < MAX_BATCH && q[i].path === '/api/event' && q[i].body.runId === first.body.runId) {
    events.push(q[i].body.event); i++
  }
  return { path: first.path, body: { runId: first.body.runId, playerId: first.body.playerId, events }, count: i }
}

/** Sends queued items in order. Drops an item the server rejects (4xx); keeps it on network or server errors. */
export async function flush(send: typeof fetch = fetch): Promise<void> {
  if (busy || !enabled) return
  busy = true
  try {
    for (;;) {
      const q = read<Item[]>(KEYS.outbox, [])
      const req = nextRequest(q)
      if (!req) { fails = 0; return }
      let res: Response
      try {
        res = await send(req.path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(req.body), keepalive: true })
      } catch { return retryLater() }
      if (res.status >= 500 || res.status === 429) return retryLater()
      // 2xx, or a 4xx that will never succeed: remove the sent items.
      write(KEYS.outbox, read<Item[]>(KEYS.outbox, []).slice(req.count))
      fails = 0
    }
  } finally { busy = false }
}

function retryLater() {
  const wait = RETRY_MS[Math.min(fails, RETRY_MS.length - 1)]
  fails++
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => { timer = null; void flush() }, wait)
}

/** Turns sync on. Call once at start-up. */
export function startSync(on: boolean) {
  enabled = on
  if (!on || typeof window === 'undefined') return
  window.addEventListener('online', () => void flush())
  void flush()
}

const SLUG = /^[A-Za-z0-9._-]{1,40}$/
const okId = (id: unknown): id is string => typeof id === 'string' && UUID.test(id)

export const sync = {
  runStart(r: { id: string; version: string; city: string }) {
    if (okId(r.id)) push('/api/run', { id: r.id, version: r.version, city: r.city })
  },
  runEnd(r: { id: string; version: string; city: string; day: number; ending: string; state: Body }) {
    if (okId(r.id)) push('/api/run', { ...r, ended: true })
  },
  event(runId: string, e: { day?: unknown; type: string; choice?: unknown; data?: Body }) {
    if (!okId(runId) || !SLUG.test(e.type)) return
    const choice = e.choice == null ? null : String(e.choice)
    const data = e.data && JSON.stringify(e.data).length <= 900 ? e.data : {}
    push('/api/event', { runId, event: {
      seq: nextSeq(runId), day: Number.isInteger(e.day) ? e.day : 0, type: e.type,
      choice: choice && SLUG.test(choice) ? choice : null, data,
    } })
  },
  feedback(f: { runId?: string | null; rating: number | null; message: string | null }) {
    push('/api/feedback', { ...f, runId: okId(f.runId) ? f.runId : null })
  },
}

/** For tests only. */
export const _test = { setEnabled: (v: boolean) => { enabled = v; busy = false; fails = 0 } }
