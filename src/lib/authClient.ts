import { createAuthClient } from 'better-auth/react'

/** Better Auth's React client. The API is same-origin, so it talks to `/api/auth` on this site. */
export const authClient = createAuthClient()

export const { useSession, signIn, signUp, signOut, sendVerificationEmail, requestPasswordReset, resetPassword } = authClient
