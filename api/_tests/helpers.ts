import type { Db, Row } from '../_lib/db.js'

export const APP_URL = 'http://localhost:3000'
export const MOM = 'user-mom'

type Responder = (params: unknown[]) => Row[] | Promise<Row[]>

/**
 * A scripted stand-in for the database: each `on(pattern, rows)` answers the SQL that matches it
 * (the latest matching rule wins). Unexpected SQL fails the test.
 */
export function fakeDb() {
  let rules: [RegExp, Responder][] = []
  const calls: { text: string; params: unknown[] }[] = []

  const db = (async (text: string, params: unknown[] = []) => {
    calls.push({ text, params })
    const rule = rules.find(([pattern]) => pattern.test(text))
    if (!rule) throw new Error(`Unexpected SQL: ${text}`)
    return rule[1](params)
  }) as Db

  return {
    db,
    calls,
    on(pattern: RegExp, answer: Row[] | Responder) {
      rules.unshift([pattern, typeof answer === 'function' ? answer : () => answer])
    },
    /** The calls whose SQL matches `pattern`. */
    callsTo(pattern: RegExp) {
      return calls.filter((c) => pattern.test(c.text))
    },
    reset() {
      rules = []
      calls.length = 0
    },
  }
}

/** A request as the browser sends it: signed in as `user` (read by the mocked requireUser). */
export function apiRequest(
  path: string,
  { method = 'GET', body, user = MOM, origin = APP_URL }: { method?: string; body?: unknown; user?: string | null; origin?: string } = {},
): Request {
  const headers = new Headers()
  if (user) headers.set('x-test-user', user)
  if (method !== 'GET') {
    headers.set('origin', origin)
    headers.set('content-type', 'application/json')
  }
  return new Request(`${APP_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
}

/** The one fake database the mocked `db.js` uses (see `mockDbModule`). */
export const fake = fakeDb()

/** For `vi.mock('../_lib/db.js', ...)`: the real module with `query` and `transaction` on `fake`. */
export async function mockDbModule(importOriginal: () => Promise<typeof import('../_lib/db.js')>) {
  const actual = await importOriginal()
  return { ...actual, query: fake.db, transaction: <T>(fn: (db: Db) => Promise<T>) => fn(fake.db) }
}

/** For `vi.mock('../_lib/auth.js', ...)`: requireUser reads the `x-test-user` header (401 without it). */
export async function mockAuthModule() {
  const { HttpError } = await import('../_lib/http.js')
  return {
    requireUser: async (req: Request) => {
      const id = req.headers.get('x-test-user')
      if (!id) throw new HttpError(401, 'Please sign in again.')
      return { id, email: `${id}@example.com`, name: id }
    },
  }
}

export const mockEnvModule = () => ({
  getEnv: () => ({ BETTER_AUTH_URL: APP_URL, DATABASE_URL: 'postgresql://u:p@localhost/db' }),
})

/** Reads a JSON reply. */
export async function readBody(res: Response): Promise<{ data?: unknown; error?: string; fieldErrors?: Record<string, string[]> }> {
  return (await res.json()) as { data?: unknown; error?: string; fieldErrors?: Record<string, string[]> }
}
