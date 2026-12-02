import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest, fake, MOM, readBody } from './helpers.js'

vi.mock('../_lib/env.js', async () => (await import('./helpers.js')).mockEnvModule())
vi.mock('../_lib/auth.js', async () => (await import('./helpers.js')).mockAuthModule())
vi.mock('../_lib/db.js', async (importOriginal) => (await import('./helpers.js')).mockDbModule(importOriginal))

const { default: handler } = await import('../notes.js')

const P1 = '11111111-1111-4111-8111-111111111111'
const N1 = '22222222-2222-4222-8222-222222222222'

const SQL = {
  findProject: /^select id from projects where id = \$1 and user_id = \$2$/,
  lockProject: /^select id from projects where id = \$1 and user_id = \$2 for update$/,
  list: /from project_notes n\s+where n\.project_id = \$1/,
  count: /count\(\*\)::int as n from project_notes/,
  insert: /insert into project_notes/,
  update: /update project_notes n/,
  delete: /delete from project_notes n/,
  touch: /update projects set updated_at = now\(\)/,
}

const row = (body = 'Ohio Star pattern.') => ({
  id: N1,
  project_id: P1,
  body,
  created_at: '2026-09-14T16:00:00.000Z',
  updated_at: '2026-09-14T16:00:00.000Z',
})

const send = (path: string, options?: Parameters<typeof apiRequest>[1]) => handler.fetch(apiRequest(path, options))
const add = (body: Record<string, unknown>) => send('/api/notes', { method: 'POST', body: { projectId: P1, ...body } })

beforeEach(() => {
  fake.reset()
  fake.on(SQL.findProject, [{ id: P1 }])
  fake.on(SQL.lockProject, [{ id: P1 }])
  fake.on(SQL.list, [row('Newer'), row('Older')])
  fake.on(SQL.count, [{ n: 3 }])
  fake.on(SQL.insert, (params) => [row(String(params[1]))])
  fake.on(SQL.update, (params) => [row(String(params[2]))])
  fake.on(SQL.delete, [{ project_id: P1 }])
  fake.on(SQL.touch, [])
})

describe('signed out, cross-site and bad ids', () => {
  it.each([
    ['GET', `/api/notes?projectId=${P1}`],
    ['POST', '/api/notes'],
    ['PUT', `/api/notes?id=${N1}`],
    ['DELETE', `/api/notes?id=${N1}`],
  ])('%s without a session → 401, no database work', async (method, path) => {
    const body = method === 'GET' ? undefined : { projectId: P1, body: 'x' }
    expect((await send(path, { method, user: null, body })).status).toBe(401)
    expect(fake.calls).toHaveLength(0)
  })

  it('a write from another origin → 403', async () => {
    expect((await send('/api/notes', { method: 'POST', origin: 'https://evil.example', body: { projectId: P1, body: 'x' } })).status).toBe(403)
    expect(fake.calls).toHaveLength(0)
  })

  it('PATCH → 405', async () => {
    expect((await send(`/api/notes?id=${N1}`, { method: 'PATCH', body: {} })).status).toBe(405)
  })

  it.each([undefined, 'p1', `${P1}' or 1=1`])('GET with projectId %j → 404', async (projectId) => {
    const path = projectId === undefined ? '/api/notes' : `/api/notes?projectId=${encodeURIComponent(projectId)}`
    expect((await send(path)).status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })

  it.each([undefined, 'p1', 42])('POST with projectId %j → 404', async (projectId) => {
    expect((await add({ projectId, body: 'Hi' })).status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })

  it.each(['PUT', 'DELETE'])('%s with a non-UUID id → 404', async (method) => {
    expect((await send('/api/notes?id=n1', { method, body: { body: 'Hi' } })).status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })
})

describe('GET: a project’s notes', () => {
  it('lists them newest first, checking the project is hers', async () => {
    const res = await send(`/api/notes?projectId=${P1}`)
    expect(res.status).toBe(200)
    const { data } = await readBody(res)
    expect(data).toEqual([
      { id: N1, projectId: P1, body: 'Newer', createdAt: '2026-09-14T16:00:00.000Z', updatedAt: '2026-09-14T16:00:00.000Z' },
      expect.objectContaining({ body: 'Older' }),
    ])
    expect(fake.callsTo(SQL.findProject)[0].params).toEqual([P1, MOM])
    expect(fake.callsTo(SQL.list)[0].text).toMatch(/order by n\.created_at desc/)
  })

  it('another user’s project → 404, and no notes are read', async () => {
    fake.on(SQL.findProject, [])
    expect((await send(`/api/notes?projectId=${P1}`)).status).toBe(404)
    expect(fake.callsTo(SQL.list)).toHaveLength(0)
  })
})

describe('POST: add a note', () => {
  it('trims the text, locks her project, saves and touches the project → 201', async () => {
    const res = await add({ body: '  Ohio Star pattern.\nFive across.  ' })
    expect(res.status).toBe(201)
    expect((await readBody(res)).data).toMatchObject({ id: N1, projectId: P1, body: 'Ohio Star pattern.\nFive across.' })
    expect(fake.callsTo(SQL.lockProject)[0].params).toEqual([P1, MOM])
    expect(fake.callsTo(SQL.insert)[0].params).toEqual([P1, 'Ohio Star pattern.\nFive across.'])
    expect(fake.callsTo(SQL.touch)[0].params).toEqual([P1])
  })

  it('keeps the text as typed, HTML and all (it is shown as plain text)', async () => {
    await add({ body: '<b>bold</b> & more' })
    expect(fake.callsTo(SQL.insert)[0].params[1]).toBe('<b>bold</b> & more')
  })

  it.each([
    [{ body: '   ' }, 'Please write something in the note.'],
    [{}, 'Please write something in the note.'],
    [{ body: 12 }, 'Please write something in the note.'],
    [{ body: 'x'.repeat(5001) }, 'Please keep a note to 5,000 characters or fewer.'],
  ])('%j → 400 with the message under the note', async (body, message) => {
    const res = await add(body)
    expect(res.status).toBe(400)
    expect((await readBody(res)).fieldErrors?.body).toEqual([message])
    expect(fake.callsTo(SQL.insert)).toHaveLength(0)
  })

  it('5,000 characters is allowed', async () => {
    expect((await add({ body: 'x'.repeat(5000) })).status).toBe(201)
  })

  it('another user’s project → 404', async () => {
    fake.on(SQL.lockProject, [])
    expect((await add({ body: 'Hi' })).status).toBe(404)
    expect(fake.callsTo(SQL.insert)).toHaveLength(0)
  })

  it('the 200th note is allowed; the 201st → 400 with a plain message', async () => {
    fake.on(SQL.count, [{ n: 199 }])
    expect((await add({ body: 'Hi' })).status).toBe(201)
    fake.on(SQL.count, [{ n: 200 }])
    const res = await add({ body: 'Hi' })
    expect(res.status).toBe(400)
    expect((await readBody(res)).error).toBe("You've reached the limit of 200 notes on a project. Delete one to add another.")
    expect(fake.callsTo(SQL.insert)).toHaveLength(1)
  })
})

describe('PUT: change a note', () => {
  it('saves the trimmed text, owned through her project, and touches the project', async () => {
    const res = await send(`/api/notes?id=${N1}`, { method: 'PUT', body: { body: ' Washed up beautifully. ' } })
    expect(res.status).toBe(200)
    expect((await readBody(res)).data).toMatchObject({ id: N1, body: 'Washed up beautifully.' })
    const [update] = fake.callsTo(SQL.update)
    expect(update.params).toEqual([N1, MOM, 'Washed up beautifully.'])
    expect(update.text).toMatch(/p\.user_id = \$2/)
    expect(update.text).toMatch(/updated_at = now\(\)/)
    expect(fake.callsTo(SQL.touch)[0].params).toEqual([P1])
  })

  it('a blank note → 400', async () => {
    expect((await send(`/api/notes?id=${N1}`, { method: 'PUT', body: { body: '' } })).status).toBe(400)
    expect(fake.callsTo(SQL.update)).toHaveLength(0)
  })

  it('another user’s note (or one that’s gone) → 404', async () => {
    fake.on(SQL.update, [])
    expect((await send(`/api/notes?id=${N1}`, { method: 'PUT', body: { body: 'Hi' } })).status).toBe(404)
    expect(fake.callsTo(SQL.touch)).toHaveLength(0)
  })
})

describe('DELETE: remove a note', () => {
  it('deletes it, owned through her project, and touches the project', async () => {
    const res = await send(`/api/notes?id=${N1}`, { method: 'DELETE' })
    expect(res.status).toBe(200)
    expect((await readBody(res)).data).toEqual({ id: N1 })
    const [del] = fake.callsTo(SQL.delete)
    expect(del.params).toEqual([N1, MOM])
    expect(del.text).toMatch(/p\.user_id = \$2/)
    expect(fake.callsTo(SQL.touch)[0].params).toEqual([P1])
  })

  it('another user’s note → 404', async () => {
    fake.on(SQL.delete, [])
    expect((await send(`/api/notes?id=${N1}`, { method: 'DELETE' })).status).toBe(404)
    expect(fake.callsTo(SQL.touch)).toHaveLength(0)
  })
})
