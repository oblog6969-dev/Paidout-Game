// POST /api/feedback: store a player's rating and comment.
import { db } from '../server/db.js'
import { handlePost } from '../server/http.js'
import { parseFeedback } from '../server/validate.js'

const MAX_FEEDBACK_PER_HOUR = 10

export default {
  fetch: (req: Request) =>
    handlePost(req, parseFeedback, async (f) => {
      const rows = await db()`
        INSERT INTO feedback (run_id, player_id, rating, message)
        SELECT (SELECT id FROM runs WHERE id = ${f.runId}::uuid AND player_id = ${f.playerId}::uuid),
               ${f.playerId}::uuid, ${f.rating}::smallint, ${f.message}
        WHERE (SELECT count(*) FROM feedback WHERE player_id = ${f.playerId}::uuid
               AND created_at > now() - interval '1 hour') < ${MAX_FEEDBACK_PER_HOUR}
        RETURNING id`
      return rows.length > 0
    }),
}
