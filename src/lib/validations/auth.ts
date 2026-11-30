import { z } from 'zod'

/** Matches Better Auth's `minPasswordLength` / `maxPasswordLength` in api/_lib/auth.ts. */
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128

export const emailField = z
  .string()
  .trim()
  .min(1, 'Please type your email.')
  .max(254, 'That email is too long.')
  .pipe(z.email('That doesn’t look like an email. Check for a typo.'))

export const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Please type your password.').max(PASSWORD_MAX, 'That password is too long.'),
})

export const signUpSchema = z.object({
  name: z.string().trim().min(1, 'Please type your name.').max(100, 'Please use a shorter name.'),
  email: emailField,
  password: z
    .string()
    .min(PASSWORD_MIN, `Please use at least ${PASSWORD_MIN} characters.`)
    .max(PASSWORD_MAX, `Please use ${PASSWORD_MAX} characters or fewer.`),
})

export const forgotPasswordSchema = z.object({ email: emailField })

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(PASSWORD_MIN, `Please use at least ${PASSWORD_MIN} characters.`)
      .max(PASSWORD_MAX, `Please use ${PASSWORD_MAX} characters or fewer.`),
    confirm: z.string().min(1, 'Please type the new password again.'),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'The two passwords don’t match. Please type them again.' })

export type SignInInput = z.infer<typeof signInSchema>
export type SignUpInput = z.infer<typeof signUpSchema>
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
