// GET /api/cleanup: delete game data older than 12 months, as the privacy page promises.
// Vercel calls it once a day (see `schedules` in vercel.json).
// It needs no key: it takes no input, returns no data, and an extra call can only
// delete what is already past the limit.
import { db } from '../server/db.js'
import { json, rateLimited } from '../server/http.js'

export default {
  async fetch(req: Request) {
    if (req.method !== 'GET') return json(405, { error: 'use GET' }, { allow: 'GET' })
    if (rateLimited(req, 5, 60_000, 'cleanup')) return json(429, { error: 'too many requests' }, { 'retry-after': '60' })
    try {
      const sql = db()
      // One day early, so that data is gone by 12 months even between two daily runs.
      // Deleting a run also deletes its events (ON DELETE CASCADE).
      const [feedback, runs] = await sql.transaction([
        sql`DELETE FROM feedback WHERE created_at < now() - interval '12 months' + interval '1 day' RETURNING id`,
        sql`DELETE FROM runs WHERE started_at < now() - interval '12 months' + interval '1 day' RETURNING id`,
      ])
      console.log(`cleanup: deleted ${runs.length} runs and ${feedback.length} feedback entries`)
      return json(200, { ok: true })
    } catch (err) {
      console.error('cleanup failed', err)
      return json(500, { error: 'server error' })
    }
  },
}
