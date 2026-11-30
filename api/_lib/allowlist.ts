import { APIError } from 'better-auth/api'

/** The error code sent back (JSON on email sign-up, `?error=` after Google) when an email isn't on the list. */
export const EMAIL_NOT_ALLOWED = 'EMAIL_NOT_ALLOWED'

/**
 * Whether `email` may create an account. `list` is `ALLOWED_EMAILS` as parsed by `env.ts`
 * (trimmed, lower-case, no blanks). An empty list lets anyone sign up.
 */
export function isEmailAllowed(email: string, list: readonly string[]): boolean {
  if (list.length === 0) return true
  return list.includes(email.trim().toLowerCase())
}

/**
 * A Better Auth `databaseHooks.user.create.before` hook that refuses emails not on `list`. It runs
 * for every new user, so it covers both email sign-up and a first Google sign-in.
 */
export function refuseUnlistedEmails(list: readonly string[]) {
  return async (user: { email: string }) => {
    if (!isEmailAllowed(user.email, list)) {
      throw new APIError('FORBIDDEN', { code: EMAIL_NOT_ALLOWED, message: 'This email is not allowed to sign up.' })
    }
  }
}
