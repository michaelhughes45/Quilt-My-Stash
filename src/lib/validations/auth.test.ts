import { describe, expect, it } from 'vitest'
import { signInSchema, signUpSchema } from './auth'

describe('signUpSchema', () => {
  it('accepts a name, email and an 8-character password, trimming text', () => {
    const r = signUpSchema.safeParse({ name: ' Mom ', email: ' mom@example.com ', password: '12345678' })
    expect(r.success && r.data).toEqual({ name: 'Mom', email: 'mom@example.com', password: '12345678' })
  })

  it.each([
    [{ name: '', email: 'mom@example.com', password: '12345678' }, 'name'],
    [{ name: 'Mom', email: 'mom', password: '12345678' }, 'email'],
    [{ name: 'Mom', email: 'mom@example.com', password: '1234567' }, 'password'],
    [{ name: 'Mom', email: 'mom@example.com', password: 'x'.repeat(129) }, 'password'],
  ])('refuses %j on %s', (input, field) => {
    const r = signUpSchema.safeParse(input)
    expect(r.success).toBe(false)
    expect(r.error?.issues[0]?.path).toEqual([field])
  })
})

describe('signInSchema', () => {
  it('needs an email and any password', () => {
    expect(signInSchema.safeParse({ email: 'mom@example.com', password: 'x' }).success).toBe(true)
    expect(signInSchema.safeParse({ email: 'mom@example.com', password: '' }).success).toBe(false)
    expect(signInSchema.safeParse({ email: '', password: 'x' }).error?.issues[0]?.message).toBe('Please type your email.')
  })
})
