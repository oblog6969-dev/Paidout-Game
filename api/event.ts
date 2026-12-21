// POST /api/event: store a batch of game events for one run.
import { db } from '../server/db.js'
import { handlePost } from '../server/http.js'
import { parseEvents } from '../server/validate.js'

const MAX_EVENTS_PER_RUN = 2_000

export default {
  fetch: (req: Request) =>
    handlePost(req, parseEvents, async (b) => {
      const rows = await db()`
        INSERT INTO events (run_id, seq, day, event_id, choice, effects)
        SELECT ${b.runId}::uuid, e.seq, e.day, e.type, e.choice, coalesce(e.data, '{}'::jsonb)
        FROM jsonb_to_recordset(${JSON.stringify(b.events)}::jsonb)
             AS e(seq int, day int, type text, choice text, data jsonb)
        WHERE EXISTS (SELECT 1 FROM runs WHERE id = ${b.runId}::uuid AND player_id = ${b.playerId}::uuid)
          AND (SELECT count(*) FROM events WHERE run_id = ${b.runId}::uuid) < ${MAX_EVENTS_PER_RUN}
        ON CONFLICT (run_id, seq) DO NOTHING
        RETURNING id`
      return rows.length > 0
    }),
}
