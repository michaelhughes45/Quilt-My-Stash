/**
 * Links put into emails, always built from `BETTER_AUTH_URL` and the token, never from the URL
 * Better Auth passes along or from request headers.
 */

/**
 * Confirm-your-email link. Better Auth checks the token, signs her in and sends her to `/signin`,
 * which moves a signed-in visitor on to her stash. A bad or expired token comes back as
 * `/signin?error=TOKEN_EXPIRED` (or `INVALID_TOKEN`) instead.
 */
export function verifyEmailLink(appUrl: string, token: string): string {
  const base = appUrl.replace(/\/+$/, '')
  return `${base}/api/auth/verify-email?token=${encodeURIComponent(token)}&callbackURL=${encodeURIComponent('/signin')}`
}

/**
 * Reset-password link. Better Auth checks the token first and sends her to
 * `/reset-password?token=…`, or `/reset-password?error=INVALID_TOKEN` when it's expired or used.
 */
export function resetPasswordLink(appUrl: string, token: string): string {
  const base = appUrl.replace(/\/+$/, '')
  return `${base}/api/auth/reset-password/${encodeURIComponent(token)}?callbackURL=${encodeURIComponent('/reset-password')}`
}
