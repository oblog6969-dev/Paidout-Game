// POST /api/run: create a run, or record how it ended.
import { db } from '../server/db.js'
import { handlePost } from '../server/http.js'
import { parseRun } from '../server/validate.js'

const MAX_NEW_RUNS_PER_HOUR = 30

export default {
  fetch: (req: Request) =>
    handlePost(req, parseRun, async (r) => {
      const rows = await db()`
        INSERT INTO runs (id, player_id, game_version, city_id, ended_at, final_day, ending_id, final_state)
        SELECT ${r.id}::uuid, ${r.playerId}::uuid, ${r.version}, ${r.city},
               CASE WHEN ${r.ended}::boolean THEN now() END, ${r.day}::int, ${r.ending}, ${r.state}::jsonb
        WHERE EXISTS (SELECT 1 FROM runs WHERE id = ${r.id}::uuid)
           OR (SELECT count(*) FROM runs WHERE player_id = ${r.playerId}::uuid
               AND started_at > now() - interval '1 hour') < ${MAX_NEW_RUNS_PER_HOUR}
        ON CONFLICT (id) DO UPDATE SET
          ended_at = EXCLUDED.ended_at, final_day = EXCLUDED.final_day,
          ending_id = EXCLUDED.ending_id, final_state = EXCLUDED.final_state
        WHERE runs.player_id = EXCLUDED.player_id AND runs.ended_at IS NULL AND EXCLUDED.ended_at IS NOT NULL
        RETURNING id`
      return rows.length > 0
    }),
}
