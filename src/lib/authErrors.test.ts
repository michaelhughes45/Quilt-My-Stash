import { describe, expect, it } from 'vitest'
import { authErrorMessage, googleErrorMessage, signInPageErrorMessage } from './authErrors'

describe('authErrorMessage', () => {
  it.each([
    [{ status: 401, code: 'INVALID_EMAIL_OR_PASSWORD' }, /email or password isn’t right/],
    [{ status: 422, code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' }, /already an account/],
    [{ status: 422, code: 'USER_ALREADY_EXISTS' }, /already an account/],
    [{ status: 400, code: 'PASSWORD_TOO_SHORT' }, /at least 8 characters/],
    [{ status: 403, code: 'EMAIL_NOT_ALLOWED' }, /This app is private/],
    [{ status: 429, code: 'INVALID_EMAIL_OR_PASSWORD' }, /Too many tries/],
    [{ status: 403, code: 'EMAIL_NOT_VERIFIED' }, /confirm your email first/],
    [{ status: 400, code: 'INVALID_TOKEN' }, /expired or was already used/],
    [{ status: 500 }, /check your connection/],
  ])('%j → plain message', (error, expected) => {
    expect(authErrorMessage(error)).toMatch(expected)
  })
})

describe('googleErrorMessage', () => {
  it.each([
    ['account_not_linked', /Sign in with your password first/],
    ['EMAIL_NOT_ALLOWED', /This app is private/],
    ['access_denied', /was stopped/],
    ['state_mismatch', /didn’t work/],
    ['<script>alert(1)</script>', /didn’t work/],
  ])('%s → plain message', (code, expected) => {
    expect(googleErrorMessage(code)).toMatch(expected)
  })
})

describe('signInPageErrorMessage', () => {
  it.each([
    ['TOKEN_EXPIRED', /That link has expired. Sign in and we’ll send a new one./],
    ['INVALID_TOKEN', /That link has expired/],
    ['USER_NOT_FOUND', /That link has expired/],
    ['account_not_linked', /Sign in with your password first/],
    ['anything else', /Google sign-in didn’t work/],
  ])('%s → plain message', (code, expected) => {
    expect(signInPageErrorMessage(code)).toMatch(expected)
  })
})
