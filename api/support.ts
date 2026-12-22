// POST /api/support: store a message from the public support form.
import { db } from '../server/db.js'
import { handlePost, json, rateLimited } from '../server/http.js'
import { parseSupport } from '../server/validate.js'

const TEN_MINUTES = 600_000
const MAX_PER_IP = 5 // per ten minutes, soft (one function instance)
const MAX_PER_EMAIL = 3 // per hour
const MAX_TOTAL = 60 // per hour, all senders

export default {
  fetch: (req: Request) => {
    if (req.method === 'POST' && rateLimited(req, MAX_PER_IP, TEN_MINUTES, 'support'))
      return json(429, { error: 'too many messages' }, { 'retry-after': '600' })
    return handlePost(req, parseSupport, async (m) => {
      if (m.spam) return true // hidden field was filled in: answer as normal, store nothing
      const rows = await db()`
        INSERT INTO support_messages (name, email, message)
        SELECT ${m.name}, ${m.email}, ${m.message}
        WHERE (SELECT count(*) FROM support_messages WHERE lower(email) = lower(${m.email})
               AND created_at > now() - interval '1 hour') < ${MAX_PER_EMAIL}
          AND (SELECT count(*) FROM support_messages
               WHERE created_at > now() - interval '1 hour') < ${MAX_TOTAL}
        RETURNING id`
      return rows.length > 0
    })
  },
}
