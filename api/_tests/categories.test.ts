import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest, fake, MOM, readBody } from './helpers.js'

vi.mock('../_lib/env.js', async () => (await import('./helpers.js')).mockEnvModule())
vi.mock('../_lib/auth.js', async () => (await import('./helpers.js')).mockAuthModule())
vi.mock('../_lib/db.js', async (importOriginal) => (await import('./helpers.js')).mockDbModule(importOriginal))

const { default: handler } = await import('../categories.js')

const ID = '11111111-1111-4111-8111-111111111111'

const LIST = /from categories c/
const COUNT = /count\(\*\)::int as n from categories/
const INSERT = /insert into categories/
const RENAME = /update categories/
const DELETE = /delete from categories/

const send = (path: string, options?: Parameters<typeof apiRequest>[1]) => handler.fetch(apiRequest(path, options))

beforeEach(() => {
  fake.reset()
  fake.on(LIST, [
    { id: ID, name: 'Christmas', fabric_count: 2 },
    { id: '22222222-2222-4222-8222-222222222222', name: 'Fall', fabric_count: '0' },
  ])
  fake.on(COUNT, [{ n: 6 }])
  fake.on(INSERT, ([, name]) => [{ id: ID, name: name as string, fabric_count: 0 }])
  fake.on(RENAME, ([, , name]) => [{ id: ID, name: name as string, fabric_count: 3 }])
  fake.on(DELETE, [{ id: ID }])
})

describe('signed out and cross-site', () => {
  it.each(['GET', 'POST', 'PUT', 'DELETE'])('%s without a session → 401', async (method) => {
    const res = await send(`/api/categories?id=${ID}`, { method, user: null, body: method === 'GET' ? undefined : { name: 'x' } })
    expect(res.status).toBe(401)
    expect(fake.calls).toHaveLength(0)
  })

  it.each(['POST', 'PUT', 'DELETE'])('%s from another origin → 403', async (method) => {
    const res = await send(`/api/categories?id=${ID}`, { method, origin: 'https://evil.example', body: { name: 'x' } })
    expect(res.status).toBe(403)
  })
})

describe('GET', () => {
  it('lists her categories with fabric counts', async () => {
    const res = await send('/api/categories')
    expect((await readBody(res)).data).toEqual([
      { id: ID, name: 'Christmas', fabricCount: 2 },
      { id: '22222222-2222-4222-8222-222222222222', name: 'Fall', fabricCount: 0 },
    ])
    expect(fake.calls[0].params).toEqual([MOM])
    expect(fake.calls[0].text).toMatch(/where c\.user_id = \$1/)
  })
})

describe('POST', () => {
  it('creates a category → 201', async () => {
    const res = await send('/api/categories', { method: 'POST', body: { name: '  Spring ', user_id: 'someone-else' } })
    expect(res.status).toBe(201)
    expect((await readBody(res)).data).toEqual({ id: ID, name: 'Spring', fabricCount: 0 })
    expect(fake.callsTo(INSERT)[0].params).toEqual([MOM, 'Spring'])
  })

  it('a name she already has (any capitals) → 400 on name', async () => {
    fake.on(INSERT, [])
    const res = await send('/api/categories', { method: 'POST', body: { name: 'christmas' } })
    expect(res.status).toBe(400)
    expect((await readBody(res)).fieldErrors?.name).toEqual(['You already have a category called “christmas”.'])
  })

  it('an empty name → 400', async () => {
    expect((await send('/api/categories', { method: 'POST', body: { name: ' ' } })).status).toBe(400)
  })

  it('the 101st category → 400 with a plain message', async () => {
    fake.on(COUNT, [{ n: 100 }])
    const res = await send('/api/categories', { method: 'POST', body: { name: 'Spring' } })
    expect(res.status).toBe(400)
    expect((await readBody(res)).error).toBe("You've reached the limit of 100 categories.")
    expect(fake.callsTo(INSERT)).toHaveLength(0)
  })
})

describe('PUT', () => {
  it('renames her category', async () => {
    const res = await send(`/api/categories?id=${ID}`, { method: 'PUT', body: { name: 'Holiday' } })
    expect(res.status).toBe(200)
    expect((await readBody(res)).data).toEqual({ id: ID, name: 'Holiday', fabricCount: 3 })
    const [call] = fake.callsTo(RENAME)
    expect(call.params).toEqual([MOM, ID, 'Holiday'])
    expect(call.text).toMatch(/where id = \$2 and user_id = \$1/)
  })

  it('a name another of her categories has → 400 on name', async () => {
    fake.on(RENAME, () => {
      throw Object.assign(new Error('duplicate key value violates unique constraint'), { code: '23505' })
    })
    const res = await send(`/api/categories?id=${ID}`, { method: 'PUT', body: { name: 'Fall' } })
    expect(res.status).toBe(400)
    expect((await readBody(res)).fieldErrors?.name).toEqual(['You already have a category called “Fall”.'])
  })

  it('another database error is a friendly 500, not the raw message', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    fake.on(RENAME, () => {
      throw Object.assign(new Error('relation does not exist'), { code: '42P01' })
    })
    const res = await send(`/api/categories?id=${ID}`, { method: 'PUT', body: { name: 'Fall' } })
    expect(res.status).toBe(500)
    expect((await readBody(res)).error).not.toMatch(/relation/)
  })

  it('another user’s category → 404', async () => {
    fake.on(RENAME, [])
    expect((await send(`/api/categories?id=${ID}`, { method: 'PUT', body: { name: 'Holiday' } })).status).toBe(404)
  })

  it('a non-UUID id → 404', async () => {
    expect((await send('/api/categories?id=c1', { method: 'PUT', body: { name: 'Holiday' } })).status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })
})

describe('DELETE', () => {
  it('deletes her category (fabric links cascade; fabrics stay)', async () => {
    const res = await send(`/api/categories?id=${ID}`, { method: 'DELETE', body: {} })
    expect(res.status).toBe(200)
    expect(fake.callsTo(DELETE)[0].params).toEqual([ID, MOM])
    expect(fake.calls.some((c) => /from fabrics/.test(c.text))).toBe(false)
  })

  it('another user’s category → 404', async () => {
    fake.on(DELETE, [])
    expect((await send(`/api/categories?id=${ID}`, { method: 'DELETE', body: {} })).status).toBe(404)
  })

  it('a non-UUID id → 404', async () => {
    expect((await send('/api/categories?id=nope', { method: 'DELETE', body: {} })).status).toBe(404)
  })
})
