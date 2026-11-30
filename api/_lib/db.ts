import { neon, Pool, type NeonQueryFunction, type PoolClient } from '@neondatabase/serverless'
import { attachDatabasePool } from '@vercel/functions'
import { getEnv } from './env.js'

let httpSql: NeonQueryFunction<false, false> | undefined
let pool: Pool | undefined

/**
 * One-shot parameterized query over HTTP: `` await sql`select * from fabrics where id = ${id}` ``.
 * Values are sent as parameters, never spliced into the SQL. It can't hold an interactive
 * transaction; use `withTransaction` for that.
 */
export function sql(strings: TemplateStringsArray, ...params: unknown[]) {
  httpSql ??= neon(getEnv().DATABASE_URL)
  return httpSql(strings, ...params)
}

/**
 * One WebSocket `Pool` per function instance, for transactions and Better Auth.
 * `attachDatabasePool` closes idle connections before Vercel suspends the instance.
 */
export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: getEnv().DATABASE_URL })
    pool.on('error', (err: Error) => console.error('Database pool error', err))
    attachDatabasePool(pool)
  }
  return pool
}

type TxPool = Pick<Pool, 'connect'>

/** Runs `fn` inside `BEGIN` / `COMMIT`, rolling back on any error. Always releases the client. */
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
  txPool: TxPool = getPool(),
): Promise<T> {
  const client = await txPool.connect()
  let broken = false
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    try {
      await client.query('ROLLBACK')
    } catch (rollbackErr) {
      broken = true
      console.error('ROLLBACK failed', rollbackErr)
    }
    throw err
  } finally {
    // A client whose rollback failed is in an unknown state: destroy it instead of reusing it.
    client.release(broken)
  }
}
