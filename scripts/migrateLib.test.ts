import { describe, expect, it } from 'vitest'
import { pendingMigrations, shouldMigrate } from './migrateLib.js'

describe('shouldMigrate', () => {
  it.each([
    ['local (no VERCEL)', {}, true],
    ['local with a stray VERCEL_ENV', { VERCEL_ENV: 'preview' }, true],
    ['Vercel production build', { VERCEL: '1', VERCEL_ENV: 'production' }, true],
    ['Vercel preview build', { VERCEL: '1', VERCEL_ENV: 'preview' }, false],
    ['Vercel development', { VERCEL: '1', VERCEL_ENV: 'development' }, false],
    ['Vercel with no VERCEL_ENV', { VERCEL: '1' }, false],
    ['Vercel with an odd VERCEL_ENV', { VERCEL: '1', VERCEL_ENV: 'Production' }, false],
  ])('%s → %s', (_label, env, expected) => {
    expect(shouldMigrate(env)).toBe(expected)
  })
})

describe('pendingMigrations', () => {
  it('returns unapplied migrations in name order', () => {
    expect(pendingMigrations(['003-c.sql', '001-init.sql', '002-auth.sql'], ['001-init.sql'])).toEqual([
      '002-auth.sql',
      '003-c.sql',
    ])
  })

  it('returns nothing when all are applied', () => {
    expect(pendingMigrations(['001-init.sql'], ['001-init.sql'])).toEqual([])
  })

  it('ignores files that are not NNN-name.sql', () => {
    expect(pendingMigrations(['README.md', 'notes.sql', '1-x.sql', '001-init.sql.bak', '001-init.sql'], [])).toEqual([
      '001-init.sql',
    ])
  })
})
