import { describe, expect, it } from 'vitest'
import { forgotPasswordSchema, resetPasswordSchema, signInSchema, signUpSchema } from './auth'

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

describe('forgotPasswordSchema', () => {
  it('trims the email and refuses a bad one', () => {
    const r = forgotPasswordSchema.safeParse({ email: ' mom@example.com ' })
    expect(r.success && r.data).toEqual({ email: 'mom@example.com' })
    expect(forgotPasswordSchema.safeParse({ email: 'mom' }).error?.issues[0]?.path).toEqual(['email'])
  })
})

describe('resetPasswordSchema', () => {
  it('accepts two matching passwords of 8 to 128 characters', () => {
    expect(resetPasswordSchema.safeParse({ password: '12345678', confirm: '12345678' }).success).toBe(true)
    const long = 'x'.repeat(128)
    expect(resetPasswordSchema.safeParse({ password: long, confirm: long }).success).toBe(true)
  })

  it.each([
    [{ password: '1234567', confirm: '1234567' }, 'password'],
    [{ password: 'x'.repeat(129), confirm: 'x'.repeat(129) }, 'password'],
    [{ password: '12345678', confirm: '' }, 'confirm'],
    [{ password: '12345678', confirm: '12345679' }, 'confirm'],
  ])('refuses %j on %s', (input, field) => {
    const r = resetPasswordSchema.safeParse(input)
    expect(r.success).toBe(false)
    expect(r.error?.issues[0]?.path).toEqual([field])
  })

  it('says plainly when they don’t match', () => {
    const r = resetPasswordSchema.safeParse({ password: '12345678', confirm: '87654321' })
    expect(r.error?.issues[0]?.message).toBe('The two passwords don’t match. Please type them again.')
  })
})
