import { LIMITS } from '../src/lib/limits.js'
import { sql } from './_lib/db.js'
import { json, methods } from './_lib/http.js'

/**
 * GET /api/health: proves Vercel Functions run, can reach the database, and can import shared
 * code from src/lib/.
 */
export default methods({
  async GET() {
    try {
      await sql`select 1`
    } catch (err) {
      console.error('Health check: database unreachable', err)
      return json(503, { error: 'The database is not reachable.' })
    }
    return json(200, { data: { ok: true, database: 'reachable', fabricLimit: LIMITS.fabrics } })
  },
})
