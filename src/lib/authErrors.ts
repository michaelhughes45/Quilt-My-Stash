import { PASSWORD_MIN } from './validations/auth'

const NOT_ALLOWED = 'This app is private. Ask Mom’s helper to add your email.'
export const RESET_LINK_EXPIRED = 'This link has expired or was already used.'
const CONFIRM_LINK_EXPIRED = 'That link has expired. Sign in and we’ll send a new one.'

export interface AuthError {
  code?: string
  status: number
}

/**
 * A plain message for a failed sign-in or sign-up. Never says more about whether an account
 * exists than Better Auth's own reply does.
 */
export function authErrorMessage(error: AuthError): string {
  if (error.status === 429) return 'Too many tries. Please wait a minute and try again.'
  switch (error.code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
      return 'That email or password isn’t right. Please check them and try again.'
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'There’s already an account with that email. Try signing in instead.'
    case 'INVALID_EMAIL':
      return 'That doesn’t look like an email. Check for a typo.'
    case 'PASSWORD_TOO_SHORT':
      return `Please use a password with at least ${PASSWORD_MIN} characters.`
    case 'PASSWORD_TOO_LONG':
      return 'Please use a shorter password.'
    case 'EMAIL_NOT_ALLOWED':
      return NOT_ALLOWED
    case 'EMAIL_NOT_VERIFIED':
      return 'Please confirm your email first. We’ve sent you a new link.'
    case 'INVALID_TOKEN':
      return RESET_LINK_EXPIRED
    default:
      return 'Something went wrong. Please check your connection and try again.'
  }
}

/**
 * A plain message for the `?error=` code Better Auth adds when a Google sign-in comes back to
 * `/signin`. Only the code is read; `error_description` comes from the URL and is never shown.
 */
export function googleErrorMessage(code: string): string {
  switch (code) {
    case 'account_not_linked':
      return 'Sign in with your password first. After you confirm your email, Google will work too.'
    case 'EMAIL_NOT_ALLOWED':
      return NOT_ALLOWED
    case 'access_denied':
      return 'Google sign-in was stopped. You can try again, or use your email and password.'
    default:
      return 'Google sign-in didn’t work. Please try again, or use your email and password.'
  }
}

/**
 * A plain message for the `?error=` code on `/signin`: an old or bad confirm-email link, or a
 * Google sign-in that came back with a problem.
 */
export function signInPageErrorMessage(code: string): string {
  switch (code) {
    case 'TOKEN_EXPIRED':
    case 'INVALID_TOKEN':
    case 'USER_NOT_FOUND':
      return CONFIRM_LINK_EXPIRED
    default:
      return googleErrorMessage(code)
  }
}
