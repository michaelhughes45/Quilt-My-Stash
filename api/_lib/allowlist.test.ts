import { isAPIError } from 'better-auth/api'
import { describe, expect, it } from 'vitest'
import { EMAIL_NOT_ALLOWED, isEmailAllowed, refuseUnlistedEmails } from './allowlist.js'
import { parseEnv } from './env.js'

const listFrom = (value: string | undefined) =>
  parseEnv({
    DATABASE_URL: 'postgres://u:p@host/db',
    BETTER_AUTH_SECRET: 'x'.repeat(32),
    BETTER_AUTH_URL: 'http://localhost:3000',
    ALLOWED_EMAILS: value,
  }).ALLOWED_EMAILS

describe('isEmailAllowed', () => {
  it.each([
    ['unset', undefined],
    ['empty', ''],
    ['only spaces and commas', ' , ,'],
  ])('lets anyone in when ALLOWED_EMAILS is %s', (_label, value) => {
    expect(isEmailAllowed('anyone@example.com', listFrom(value))).toBe(true)
  })

  const list = listFrom(' Mom@Example.com , helper@example.com,')

  it.each([
    ['mom@example.com', true],
    ['MOM@EXAMPLE.COM', true],
    ['  helper@example.com ', true],
    ['stranger@example.com', false],
    ['mom@example.com.evil.com', false],
    ['om@example.com', false],
    ['', false],
  ])('%s → %s', (email, allowed) => {
    expect(isEmailAllowed(email, list)).toBe(allowed)
  })
})

describe('refuseUnlistedEmails', () => {
  it('does nothing for a listed email or an empty list', async () => {
    await expect(refuseUnlistedEmails(['mom@example.com'])({ email: 'Mom@example.com' })).resolves.toBeUndefined()
    await expect(refuseUnlistedEmails([])({ email: 'anyone@example.com' })).resolves.toBeUndefined()
  })

  it('throws a 403 APIError with EMAIL_NOT_ALLOWED for anyone else', async () => {
    const error = await refuseUnlistedEmails(['mom@example.com'])({ email: 'stranger@example.com' }).catch((e: unknown) => e)
    if (!isAPIError(error)) throw new Error('expected an APIError')
    expect(error.statusCode).toBe(403)
    expect(error.body?.code).toBe(EMAIL_NOT_ALLOWED)
  })
})
