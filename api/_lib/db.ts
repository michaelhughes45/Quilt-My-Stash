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

/** A row from the database before it is mapped (`rows.ts`). */
export type Row = Record<string, unknown>

/**
 * Runs one `$1, $2` placeholder query and returns its rows. The same shape works over HTTP
 * (`query`) and inside a transaction (`transaction`), so a resource's SQL is written once.
 */
export type Db = <T = Row>(text: string, params?: unknown[]) => Promise<T[]>

/** One-shot placeholder query over HTTP (values sent as parameters, never spliced in). */
export const query: Db = async <T = Row>(text: string, params: unknown[] = []) => {
  httpSql ??= neon(getEnv().DATABASE_URL)
  return (await httpSql.query(text, params)) as T[]
}

/** `Db` on a transaction's client. */
export function clientDb(client: Pick<PoolClient, 'query'>): Db {
  return async <T = Row>(text: string, params: unknown[] = []) => (await client.query(text, params)).rows as T[]
}

/** `withTransaction`, handing `fn` a `Db`. */
export function transaction<T>(fn: (db: Db) => Promise<T>): Promise<T> {
  return withTransaction((client) => fn(clientDb(client)))
}

/** Postgres unique_violation (23505), from either driver. */
export function isUniqueViolation(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && err.code === '23505'
}

/** Postgres foreign_key_violation (23503), from either driver. */
export function isForeignKeyViolation(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && err.code === '23503'
}
