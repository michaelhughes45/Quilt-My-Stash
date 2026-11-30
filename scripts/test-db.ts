/** npm run db:test: checks the database in DATABASE_URL answers, and lists its tables. */
import { neon } from '@neondatabase/serverless'
import { loadLocalEnv } from './loadEnv.js'

async function main(): Promise<void> {
  loadLocalEnv()
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set')

  const sql = neon(url)
  const [{ now, version }] = (await sql`select now() as now, version() as version`) as [
    { now: Date; version: string },
  ]
  console.log(`Connected to ${new URL(url).hostname}`)
  console.log(`Server time: ${now.toISOString()}`)
  console.log(version)

  const tables = (await sql`
    select table_name from information_schema.tables
    where table_schema = 'public' order by table_name
  `) as { table_name: string }[]
  console.log(tables.length === 0 ? 'No tables yet.' : `Tables: ${tables.map((t) => t.table_name).join(', ')}`)
}

main().catch((err: unknown) => {
  console.error(err)
  process.exit(1)
})
