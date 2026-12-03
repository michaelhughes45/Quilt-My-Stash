import { describe, expect, it } from 'vitest'
import { parseEnv } from './env.js'

const DB = 'postgresql://user:secret@ep-x-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require'
const AUTH = { BETTER_AUTH_SECRET: 'x'.repeat(32), BETTER_AUTH_URL: 'http://localhost:3000' }

describe('parseEnv', () => {
  it('needs DATABASE_URL and the Better Auth secret and URL', () => {
    const env = parseEnv({ DATABASE_URL: DB, ...AUTH })
    expect(env.DATABASE_URL).toBe(DB)
    expect(env.BETTER_AUTH_URL).toBe('http://localhost:3000')
    expect(env.GOOGLE_CLIENT_ID).toBeUndefined()
    expect(env.ALLOWED_EMAILS).toEqual([])
  })

  it('refuses a missing Better Auth secret or URL', () => {
    expect(() => parseEnv({ DATABASE_URL: DB })).toThrow(/BETTER_AUTH_SECRET, BETTER_AUTH_URL/)
  })

  it('treats empty optional values as not set', () => {
    const env = parseEnv({ DATABASE_URL: DB, ...AUTH, GOOGLE_CLIENT_ID: '', RESEND_API_KEY: '  ' })
    expect(env.GOOGLE_CLIENT_ID).toBeUndefined()
    expect(env.RESEND_API_KEY).toBeUndefined()
    expect(env.EMAIL_FROM).toBe('Quilt My Stash <onboarding@resend.dev>')
  })

  it('splits and lowercases ALLOWED_EMAILS', () => {
    const env = parseEnv({ DATABASE_URL: DB, ...AUTH, ALLOWED_EMAILS: ' Mom@Example.com, ,me@example.com ' })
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

  describe('on the live site (VERCEL_ENV=production)', () => {
    const LIVE = {
      DATABASE_URL: DB,
      ...AUTH,
      VERCEL_ENV: 'production',
      RESEND_API_KEY: 're_x',
      EMAIL_FROM: 'Quilt My Stash <hello@example.com>',
      BLOB_STORE_ID: 'store_x',
    }

    it('accepts a complete setup', () => {
      expect(parseEnv(LIVE).EMAIL_FROM).toBe('Quilt My Stash <hello@example.com>')
    })

    it('refuses a missing email key, the default sender or a missing photo store', () => {
      expect(() => parseEnv({ ...LIVE, RESEND_API_KEY: '' })).toThrow(/RESEND_API_KEY/)
      expect(() => parseEnv({ ...LIVE, EMAIL_FROM: undefined })).toThrow(/EMAIL_FROM/)
      expect(() => parseEnv({ ...LIVE, BLOB_STORE_ID: undefined })).toThrow(/BLOB_STORE_ID/)
    })

    it('does not apply to preview or local', () => {
      expect(() => parseEnv({ DATABASE_URL: DB, ...AUTH, VERCEL_ENV: 'preview' })).not.toThrow()
      expect(() => parseEnv({ DATABASE_URL: DB, ...AUTH })).not.toThrow()
    })
  })
})
