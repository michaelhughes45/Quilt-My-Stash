import { waitUntil } from '@vercel/functions'
import { betterAuth } from 'better-auth'
import { resetPasswordLink, verifyEmailLink } from './authLinks.js'
import { getPool } from './db.js'
import { refuseUnlistedEmails } from './allowlist.js'
import { sendPasswordResetEmail, sendVerificationEmail } from './email.js'
import { getEnv, type Env } from './env.js'
import { HttpError } from './http.js'

const DAY = 60 * 60 * 24

/** Google, when its client id and secret are set. Without them the Google button shows a plain error. */
function googleProvider(env: Env) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return {}
  return {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      // Always show Google's account chooser, so a shared computer doesn't pick the last person.
      prompt: 'select_account' as const,
    },
  }
}

function createAuth() {
  const env = getEnv()
  return betterAuth({
    appName: 'Quilt My Stash',
    baseURL: env.BETTER_AUTH_URL,
    basePath: '/api/auth',
    secret: env.BETTER_AUTH_SECRET,
    database: getPool(),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      // Email/password accounts can't sign in until the confirm link is used.
      requireEmailVerification: true,
      // The link is ours (authLinks.ts), built from BETTER_AUTH_URL and the token.
      sendResetPassword: async ({ user, token }) => {
        await sendPasswordResetEmail(user, resetPasswordLink(env.BETTER_AUTH_URL, token))
      },
      resetPasswordTokenExpiresIn: 60 * 60,
      // A new password signs out every device (other devices may keep a cached session for up
      // to the cookie cache's 5 minutes).
      revokeSessionsOnPasswordReset: true,
    },
    emailVerification: {
      sendOnSignUp: true,
      // Signing in to an unconfirmed account sends a fresh link (so an expired one isn't a dead end).
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: DAY,
      sendVerificationEmail: async ({ user, token }) => {
        await sendVerificationEmail(user, verifyEmailLink(env.BETTER_AUTH_URL, token))
      },
    },
    socialProviders: googleProvider(env),
    // Google errors Better Auth can't tie to a sign-in attempt (an expired or missing state cookie)
    // would otherwise land on its own /api/auth/error page. Send them to /signin like the rest.
    onAPIError: { errorURL: `${env.BETTER_AUTH_URL}/signin` },
    account: {
      // A Google sign-in with the same email joins that account, but only once its email is
      // confirmed (requireLocalEmailVerified, Better Auth's default). Never set trustedProviders.
      accountLinking: { enabled: true, requireLocalEmailVerified: true },
    },
    databaseHooks: {
      // Covers email sign-up and a first Google sign-in. Empty ALLOWED_EMAILS = anyone.
      user: { create: { before: refuseUnlistedEmails(env.ALLOWED_EMAILS) } },
    },
    session: {
      // Long sessions so the home-screen app stays signed in.
      expiresIn: 60 * DAY,
      updateAge: DAY,
      // A signed copy of the session in a cookie, so requireUser() skips the database for 5 minutes.
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    rateLimit: {
      enabled: true,
      storage: 'database',
      // Better Auth already limits sign-in, sign-up, request-password-reset and
      // send-verification-email; setting the new password needs its own rule.
      customRules: {
        '/reset-password': { window: 60, max: 5 },
        '/reset-password/*': { window: 60, max: 10 },
      },
    },
    advanced: {
      // Vercel sets these to the real client address; without them every visitor shares one limit.
      ipAddress: { ipAddressHeaders: ['x-forwarded-for', 'x-real-ip'] },
      useSecureCookies: env.BETTER_AUTH_URL.startsWith('https://'),
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax' },
      // Emails are sent after the reply, so "forgot password" answers just as fast whether or
      // not the account exists.
      backgroundTasks: { handler: waitUntil },
    },
  })
}

/** The Better Auth instance (the CLI also reads it from here to generate the tables). */
export const auth = createAuth()

/** The signed-in user, as every `/api` function sees it. */
export interface SessionUser {
  id: string
  email: string
  name: string
}

type GetSession = (headers: Headers) => Promise<{ user: SessionUser } | null>

const getSessionFromAuth: GetSession = (headers) => auth.api.getSession({ headers })

/**
 * Reads the session from the request's cookies. Throws a 401 (sent by `methods()`) when there is
 * no valid session. Every `/api` function except `/api/auth/*` starts with this.
 */
export async function requireUser(req: Request, getSession: GetSession = getSessionFromAuth): Promise<SessionUser> {
  const session = await getSession(req.headers)
  if (!session) throw new HttpError(401, 'Please sign in again.')
  const { id, email, name } = session.user
  return { id, email, name }
}
