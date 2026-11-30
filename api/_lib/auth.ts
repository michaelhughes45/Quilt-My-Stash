import { betterAuth } from 'better-auth'
import { getPool } from './db.js'
import { getEnv } from './env.js'
import { HttpError } from './http.js'

const DAY = 60 * 60 * 24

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
    },
    advanced: {
      // Vercel sets these to the real client address; without them every visitor shares one limit.
      ipAddress: { ipAddressHeaders: ['x-forwarded-for', 'x-real-ip'] },
      useSecureCookies: env.BETTER_AUTH_URL.startsWith('https://'),
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax' },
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
