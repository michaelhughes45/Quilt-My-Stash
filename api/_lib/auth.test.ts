import { describe, expect, it, vi } from 'vitest'

vi.mock('./env.js', () => ({
  getEnv: () => ({
    DATABASE_URL: 'postgresql://u:p@localhost/db',
    BETTER_AUTH_SECRET: 'x'.repeat(32),
    BETTER_AUTH_URL: 'http://localhost:3000',
    ALLOWED_EMAILS: [],
  }),
}))
vi.mock('./db.js', () => ({ getPool: () => ({ connect: vi.fn() }) }))

const { requireUser } = await import('./auth.js')
const { HttpError, methods, json } = await import('./http.js')

const req = () => new Request('http://localhost:3000/api/me', { headers: { cookie: 'a=b' } })
const mom = { id: 'u1', email: 'mom@example.com', name: 'Mom' }

describe('requireUser', () => {
  it('returns id, email and name from the session', async () => {
    const getSession = vi.fn().mockResolvedValue({ user: { ...mom, image: null, emailVerified: false } })
    await expect(requireUser(req(), getSession)).resolves.toEqual(mom)
    expect(getSession.mock.calls[0]?.[0].get('cookie')).toBe('a=b')
  })

  it('throws a 401 when there is no session', async () => {
    const err = await requireUser(req(), async () => null).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(HttpError)
    expect((err as InstanceType<typeof HttpError>).status).toBe(401)
  })

  it('becomes a 401 JSON reply inside methods()', async () => {
    const handler = methods(
      { GET: async (r) => json(200, { data: await requireUser(r, async () => null) }) },
      { appUrl: () => 'http://localhost:3000' },
    )
    const res = await handler.fetch(req())
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Please sign in again.' })
  })
})
