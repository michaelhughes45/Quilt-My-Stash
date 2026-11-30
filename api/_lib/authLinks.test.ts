import { describe, expect, it } from 'vitest'
import { resetPasswordLink, verifyEmailLink } from './authLinks.js'

describe('verifyEmailLink', () => {
  it('points at Better Auth on BETTER_AUTH_URL and comes back to /signin', () => {
    expect(verifyEmailLink('https://quilt.example.com', 'a.b-c_d')).toBe(
      'https://quilt.example.com/api/auth/verify-email?token=a.b-c_d&callbackURL=%2Fsignin',
    )
  })

  it('drops a trailing slash and encodes the token', () => {
    expect(verifyEmailLink('http://localhost:3000/', 'a&b=c')).toBe(
      'http://localhost:3000/api/auth/verify-email?token=a%26b%3Dc&callbackURL=%2Fsignin',
    )
  })
})

describe('resetPasswordLink', () => {
  it('checks the token first, then lands on /reset-password', () => {
    expect(resetPasswordLink('https://quilt.example.com', 'Tok3n')).toBe(
      'https://quilt.example.com/api/auth/reset-password/Tok3n?callbackURL=%2Freset-password',
    )
  })

  it('encodes a token that could change the path', () => {
    expect(resetPasswordLink('http://localhost:3000/', '../x?y')).toBe(
      'http://localhost:3000/api/auth/reset-password/..%2Fx%3Fy?callbackURL=%2Freset-password',
    )
  })
})
