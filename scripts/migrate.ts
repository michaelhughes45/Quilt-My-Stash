/**
 * npm run db:migrate: applies each db/migrations/*.sql not yet recorded in schema_migrations,
 * in name order, each in its own transaction, over the direct (unpooled) connection.
 */
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Client } from '@neondatabase/serverless'
import { loadLocalEnv } from './loadEnv.js'
import { pendingMigrations, shouldMigrate } from './migrateLib.js'

const MIGRATIONS_DIR = 'db/migrations'
/** Any fixed number; stops two builds migrating at the same time. */
const LOCK_KEY = 4_172_093

async function main(): Promise<void> {
  if (!shouldMigrate(process.env)) {
    console.log('Migrations skipped on a Preview build')
    return
  }

  loadLocalEnv()
  const url = process.env.DATABASE_URL_UNPOOLED
  if (!url) throw new Error('DATABASE_URL_UNPOOLED is not set')

  const client = new Client({ connectionString: url })
  await client.connect()
  try {
    await client.query('select pg_advisory_lock($1)', [LOCK_KEY])
    await client.query(
      'create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())',
    )
    const { rows } = await client.query<{ name: string }>('select name from schema_migrations')
    const files = await readdir(MIGRATIONS_DIR)
    const pending = pendingMigrations(
      files,
      rows.map((r) => r.name),
    )

    if (pending.length === 0) {
      console.log('Database is up to date. No migrations applied.')
      return
    }

    for (const name of pending) {
      const text = await readFile(join(MIGRATIONS_DIR, name), 'utf8')
      try {
        await client.query('BEGIN')
        await client.query(text)
        await client.query('insert into schema_migrations (name) values ($1)', [name])
        await client.query('COMMIT')
        console.log(`Applied ${name}`)
      } catch (err) {
        await client.query('ROLLBACK').catch((rollbackErr: unknown) => console.error('ROLLBACK failed', rollbackErr))
        throw new Error(`Migration ${name} failed and was rolled back`, { cause: err })
      }
    }
    console.log(`Applied ${pending.length} migration${pending.length === 1 ? '' : 's'}.`)
  } finally {
    await client.end()
  }
}

main().catch((err: unknown) => {
  console.error(err)
  process.exit(1)
})
