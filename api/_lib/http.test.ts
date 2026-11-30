import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { withTransaction } from './db.js'
import { HttpError, isAllowedWrite, methods, parse, requireId } from './http.js'

const APP = 'http://localhost:3000'
const ID = '3f2b8c1e-4d5a-4e6f-9a7b-1c2d3e4f5a6b'

function request(method: string, headers: Record<string, string> = {}, path = '/api/things') {
  return new Request(`${APP}${path}`, { method, headers, body: method === 'GET' ? undefined : '{}' })
}

const goodWrite = { origin: APP, 'content-type': 'application/json' }

function handler() {
  return methods(
    {
      GET: () => Response.json({ data: 'got' }),
      POST: () => Response.json({ data: 'posted' }, { status: 201 }),
      DELETE: () => Response.json({ data: 'deleted' }),
    },
    { appUrl: () => APP },
  )
}

describe('methods()', () => {
  it('calls the handler for its method', async () => {
    const res = await handler().fetch(request('GET'))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ data: 'got' })
  })

  it('answers 405 with Allow for a method with no handler', async () => {
    const res = await handler().fetch(request('PUT', goodWrite))
    expect(res.status).toBe(405)
    expect(res.headers.get('allow')).toBe('GET, POST, DELETE')
  })

  it('lets a same-origin JSON write through', async () => {
    const res = await handler().fetch(request('POST', goodWrite))
    expect(res.status).toBe(201)
  })

  it('accepts a charset on the JSON content type', async () => {
    const res = await handler().fetch(
      request('POST', { origin: APP, 'content-type': 'application/json; charset=utf-8' }),
    )
    expect(res.status).toBe(201)
  })

  it.each([
    ['no Origin', { 'content-type': 'application/json' }],
    ['another site', { origin: 'https://evil.example', 'content-type': 'application/json' }],
    ['a look-alike origin', { origin: 'http://localhost:3000.evil.example', 'content-type': 'application/json' }],
    ['a different port', { origin: 'http://localhost:3001', 'content-type': 'application/json' }],
    ['a form post', { origin: APP, 'content-type': 'application/x-www-form-urlencoded' }],
    ['text/plain', { origin: APP, 'content-type': 'text/plain' }],
    ['no Content-Type', { origin: APP }],
  ])('refuses a write with %s (403)', async (_label, headers) => {
    const post = await handler().fetch(request('POST', headers))
    const del = await handler().fetch(request('DELETE', headers))
    expect(post.status).toBe(403)
    expect(del.status).toBe(403)
  })

  it('refuses every write when the app URL is not configured', async () => {
    const h = methods({ POST: () => new Response('x') }, { appUrl: () => undefined })
    expect((await h.fetch(request('POST', goodWrite))).status).toBe(403)
  })

  it('does not apply the origin check to GET', async () => {
    const res = await handler().fetch(request('GET', { origin: 'https://evil.example' }))
    expect(res.status).toBe(200)
  })

  it('turns an HttpError into its status and message', async () => {
    const h = methods(
      {
        GET: () => {
          throw new HttpError(409, 'Already there.')
        },
      },
      { appUrl: () => APP },
    )
    const res = await h.fetch(request('GET'))
    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({ error: 'Already there.' })
  })

  it('logs an unexpected error and sends a friendly 500 without its details', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const h = methods(
      {
        GET: () => {
          throw new Error('relation "secret_table" does not exist')
        },
      },
      { appUrl: () => APP },
    )
    const res = await h.fetch(request('GET'))
    const body = (await res.json()) as { error: string }
    expect(res.status).toBe(500)
    expect(body.error).not.toContain('secret_table')
    expect(log).toHaveBeenCalled()
  })
})

describe('isAllowedWrite', () => {
  it('ignores a path on the app URL', () => {
    expect(isAllowedWrite(request('POST', goodWrite), `${APP}/some/path`)).toBe(true)
  })

  it('refuses when the app URL is not a URL', () => {
    expect(isAllowedWrite(request('POST', goodWrite), 'not a url')).toBe(false)
  })
})

describe('requireId', () => {
  it('returns a valid UUID', () => {
    expect(requireId(request('GET', {}, `/api/things?id=${ID}`))).toBe(ID)
  })

  it.each([
    ['missing', '/api/things'],
    ['empty', '/api/things?id='],
    ['not a uuid', '/api/things?id=abc'],
    ['sql', "/api/things?id=1'%20or%201=1--"],
    ['uuid with extra', `/api/things?id=${ID}x`],
  ])('throws 404 when the id is %s', (_label, path) => {
    try {
      requireId(request('GET', {}, path))
      expect.unreachable()
    } catch (err) {
      expect(err).toBeInstanceOf(HttpError)
      expect((err as HttpError).status).toBe(404)
    }
  })

  it('becomes a 404 reply through methods()', async () => {
    const h = methods({ GET: (req) => Response.json({ data: requireId(req) }) }, { appUrl: () => APP })
    const res = await h.fetch(request('GET', {}, '/api/things?id=nope'))
    expect(res.status).toBe(404)
  })
})

describe('parse', () => {
  const schema = z.object({ name: z.string().trim().min(1, 'Give it a name.'), qty: z.number().min(0) })

  it('returns the parsed value', () => {
    expect(parse(schema, { name: ' Navy ', qty: 1 })).toEqual({ name: 'Navy', qty: 1 })
  })

  it('throws a 400 with field errors', () => {
    try {
      parse(schema, { name: '', qty: -1 })
      expect.unreachable()
    } catch (err) {
      const e = err as HttpError
      expect(e.status).toBe(400)
      expect(e.fieldErrors?.name).toEqual(['Give it a name.'])
      expect(e.fieldErrors?.qty).toHaveLength(1)
    }
  })

  it('sends field errors in the reply', async () => {
    const h = methods({ GET: () => Response.json(parse(schema, {})) }, { appUrl: () => APP })
    const res = await h.fetch(request('GET'))
    const body = (await res.json()) as { fieldErrors: Record<string, string[]> }
    expect(res.status).toBe(400)
    expect(Object.keys(body.fieldErrors).sort()).toEqual(['name', 'qty'])
  })
})

describe('withTransaction', () => {
  function fakePool(failOn?: string) {
    const calls: string[] = []
    const client = {
      query: vi.fn(async (text: string) => {
        calls.push(text)
        if (text === failOn) throw new Error(`${text} failed`)
        return { rows: [] }
      }),
      release: vi.fn(),
    }
    // Only connect() is used; the fake client covers the methods withTransaction calls.
    const pool = { connect: vi.fn(async () => client) } as unknown as Parameters<typeof withTransaction>[1]
    return { pool, client, calls }
  }

  it('commits and returns the result', async () => {
    const { pool, client, calls } = fakePool()
    const result = await withTransaction(async (c) => {
      await c.query('UPDATE x')
      return 42
    }, pool)
    expect(result).toBe(42)
    expect(calls).toEqual(['BEGIN', 'UPDATE x', 'COMMIT'])
    expect(client.release).toHaveBeenCalledWith(false)
  })

  it('rolls back, releases and rethrows when the work fails', async () => {
    const { pool, client, calls } = fakePool('UPDATE x')
    await expect(withTransaction((c) => c.query('UPDATE x'), pool)).rejects.toThrow('UPDATE x failed')
    expect(calls).toEqual(['BEGIN', 'UPDATE x', 'ROLLBACK'])
    expect(client.release).toHaveBeenCalledWith(false)
  })

  it('rolls back when COMMIT fails', async () => {
    const { pool, calls } = fakePool('COMMIT')
    await expect(withTransaction(async () => 1, pool)).rejects.toThrow('COMMIT failed')
    expect(calls).toEqual(['BEGIN', 'COMMIT', 'ROLLBACK'])
  })

  it('destroys the client when ROLLBACK itself fails, and still throws the original error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { pool, client } = fakePool('ROLLBACK')
    await expect(
      withTransaction(async () => {
        throw new Error('work failed')
      }, pool),
    ).rejects.toThrow('work failed')
    expect(client.release).toHaveBeenCalledWith(true)
  })
})
