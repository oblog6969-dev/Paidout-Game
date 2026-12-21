// GET /api/stats: run totals per game version and per ending. No player data.
import { db } from '../server/db.js'
import { json, rateLimited } from '../server/http.js'

export default {
  async fetch(req: Request) {
    if (req.method !== 'GET') return json(405, { error: 'use GET' }, { allow: 'GET' })
    if (rateLimited(req)) return json(429, { error: 'too many requests' }, { 'retry-after': '60' })
    try {
      const sql = db()
      const [byVersion, byEnding] = await Promise.all([
        sql`SELECT game_version AS version, count(*)::int AS runs,
                   count(ended_at)::int AS finished, round(avg(final_day), 1)::float AS avg_day
            FROM runs GROUP BY 1 ORDER BY 1`,
        sql`SELECT game_version AS version, ending_id AS ending, count(*)::int AS runs
            FROM runs WHERE ended_at IS NOT NULL GROUP BY 1, 2 ORDER BY 1, 3 DESC`,
      ])
      return json(200, { byVersion, byEnding }, { 'cache-control': 'public, s-maxage=60' })
    } catch (err) {
      console.error('stats failed', err)
      return json(500, { error: 'server error' })
    }
  },
}
