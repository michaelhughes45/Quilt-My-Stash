import { describe, expect, it } from 'vitest'
import { parseEnv } from './env.js'

const DB = 'postgresql://user:secret@ep-x-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require'

describe('parseEnv', () => {
  it('needs only DATABASE_URL for now', () => {
    const env = parseEnv({ DATABASE_URL: DB })
    expect(env.DATABASE_URL).toBe(DB)
    expect(env.BETTER_AUTH_URL).toBeUndefined()
    expect(env.ALLOWED_EMAILS).toEqual([])
  })

  it('treats empty values as not set', () => {
    const env = parseEnv({ DATABASE_URL: DB, BETTER_AUTH_URL: '', BETTER_AUTH_SECRET: '  ' })
    expect(env.BETTER_AUTH_URL).toBeUndefined()
    expect(env.BETTER_AUTH_SECRET).toBeUndefined()
  })

  it('splits and lowercases ALLOWED_EMAILS', () => {
    const env = parseEnv({ DATABASE_URL: DB, ALLOWED_EMAILS: ' Mom@Example.com, ,me@example.com ' })
    expect(env.ALLOWED_EMAILS).toEqual(['mom@example.com', 'me@example.com'])
  })

  it('names bad variables without printing their values', () => {
    expect(() => parseEnv({ DATABASE_URL: 'mysql://secret-value', BETTER_AUTH_SECRET: 'short' })).toThrow(
      /DATABASE_URL, BETTER_AUTH_SECRET/,
    )
    try {
      parseEnv({ DATABASE_URL: 'mysql://secret-value' })
    } catch (err) {
      expect((err as Error).message).not.toContain('secret-value')
    }
  })

  it('throws when DATABASE_URL is missing', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/)
  })
})
