import { neon, type NeonQueryFunction } from '@neondatabase/serverless'

declare const process: { env: Record<string, string | undefined> }

let sql: NeonQueryFunction<false, false> | null = null

/** Neon HTTP client. DATABASE_URL is read on the server only. */
export function db(): NeonQueryFunction<false, false> {
  if (!sql) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error('DATABASE_URL is not set')
    sql = neon(url)
  }
  return sql
}
