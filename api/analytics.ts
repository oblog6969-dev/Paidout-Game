// Admin only. GET /api/analytics: recent runs, events and feedback from all players,
// in the same shape as the game's local records, so the dashboard's Stats tab can show both.
import { requireAdmin } from '../server/admin.js'
import { db } from '../server/db.js'
import { json } from '../server/http.js'

const MAX_RUNS = 1_000
const MAX_EVENTS = 5_000
const MAX_FEEDBACK = 200

export default {
  async fetch(req: Request) {
    const denied = await requireAdmin(req)
    if (denied) return denied
    if (req.method !== 'GET') return json(405, { error: 'use GET' }, { allow: 'GET' })
    try {
      const sql = db()
      const [totals, runs, events, feedback] = await Promise.all([
        sql`SELECT count(*)::int AS started, count(ended_at)::int AS finished,
                   count(DISTINCT player_id)::int AS players FROM runs`,
        sql`SELECT id AS "runId", city_id AS city, ending_id AS ending, final_day AS day,
                   final_state->'score' AS score, final_state->'money' AS money,
                   final_state->'durationMs' AS "durationMs", final_state->>'deathCause' AS "deathCause",
                   (extract(epoch FROM ended_at) * 1000)::float8 AS t
            FROM runs WHERE ended_at IS NOT NULL ORDER BY ended_at DESC LIMIT ${MAX_RUNS}`,
        // The game does not send run_end as an event, so it is made from the run row.
        sql`SELECT * FROM (
              SELECT run_id AS "runId", event_id AS type, choice AS id, day, effects->>'ev' AS ev,
                     effects->'ok' AS ok, effects->'answer' AS answer, created_at AS at FROM events
              UNION ALL
              SELECT id, 'run_end', NULL, final_day, NULL, NULL, NULL, ended_at FROM runs WHERE ended_at IS NOT NULL
            ) e ORDER BY at DESC LIMIT ${MAX_EVENTS}`,
        sql`SELECT f.run_id AS "runId", r.city_id AS city, r.ending_id AS ending, r.final_day AS day,
                   CASE WHEN f.rating >= 4 THEN 'up' WHEN f.rating <= 2 THEN 'down' END AS vote,
                   coalesce(f.message, '') AS text, (extract(epoch FROM f.created_at) * 1000)::float8 AS t
            FROM (SELECT * FROM feedback ORDER BY created_at DESC LIMIT ${MAX_FEEDBACK}) f
            LEFT JOIN runs r ON r.id = f.run_id ORDER BY f.created_at`,
      ])
      return json(200, { ...totals[0], data: { lsg_runs: runs, lsg_events: events, lsg_feedback: feedback } })
    } catch (err) {
      console.error('analytics failed', err)
      return json(500, { error: 'server error' })
    }
  },
}
