import { PASSWORD_MIN } from './validations/auth'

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
    default:
      return 'Something went wrong. Please check your connection and try again.'
  }
}
