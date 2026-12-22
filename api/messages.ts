// Admin only. GET /api/messages: support messages, newest first.
// POST /api/messages { id, read }: mark one as read or unread.
import { requireAdmin } from '../server/admin.js'
import { db } from '../server/db.js'
import { handlePost, json } from '../server/http.js'
import { parseMarkRead } from '../server/validate.js'

const PAGE = 200

export default {
  async fetch(req: Request) {
    const denied = await requireAdmin(req)
    if (denied) return denied
    if (req.method === 'POST')
      return handlePost(req, parseMarkRead, async ({ id, read }) => {
        const rows = await db()`
          UPDATE support_messages
          SET read_at = CASE WHEN ${read}::boolean THEN coalesce(read_at, now()) END
          WHERE id = ${id}::bigint RETURNING id`
        return rows.length > 0
      })
    if (req.method !== 'GET') return json(405, { error: 'use GET or POST' }, { allow: 'GET, POST' })
    try {
      const sql = db()
      const [messages, counts] = await Promise.all([
        sql`SELECT id::text AS id, name, email, message, created_at, read_at
            FROM support_messages ORDER BY created_at DESC, id DESC LIMIT ${PAGE}`,
        sql`SELECT count(*)::int AS total, count(*) FILTER (WHERE read_at IS NULL)::int AS unread
            FROM support_messages`,
      ])
      return json(200, { messages, ...counts[0] })
    } catch (err) {
      console.error('messages failed', err)
      return json(500, { error: 'server error' })
    }
  },
}
