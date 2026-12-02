import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest, fake, MOM, readBody } from './helpers.js'

vi.mock('../_lib/env.js', async () => (await import('./helpers.js')).mockEnvModule())
vi.mock('../_lib/auth.js', async () => (await import('./helpers.js')).mockAuthModule())
vi.mock('../_lib/db.js', async (importOriginal) => (await import('./helpers.js')).mockDbModule(importOriginal))

const { default: handler } = await import('../fabrics.js')

const ID = '6f1c2a5e-8a4b-4d7e-9b1a-2c3d4e5f6a7b'
const NEW_ID = '0b9d8c7e-1a2b-4c3d-8e4f-5a6b7c8d9e0f'
const XMAS = '11111111-1111-4111-8111-111111111111'
const FALL = '22222222-2222-4222-8222-222222222222'

const fabricRow = (over: Record<string, unknown> = {}) => ({
  id: ID,
  kind: 'yardage',
  precut_type: null,
  name: 'Red gingham',
  fabric_type: 'Cotton',
  qty: '0.750',
  collection: null,
  maker: null,
  notes: null,
  date_added: '2025-12-02',
  updated_at: new Date('2026-11-30T15:00:00Z'),
  categories: [{ id: XMAS, name: 'Christmas' }],
  spoken_for: '0',
  project_names: [],
  ...over,
})

const yardage = { kind: 'yardage', name: 'Navy flannel', qty: '3', today: '2026-11-30' }

const SELECT = /from fabric_summary f/
const COUNT_FABRICS = /count\(\*\)::int as n from fabrics/
const COUNT_CATEGORIES = /count\(\*\)::int as n from categories/
const FIND_CATEGORIES = /select id, lower\(name\) as key from categories/
const INSERT_CATEGORIES = /insert into categories/
const INSERT_FABRIC = /insert into fabrics/
const LINK = /insert into fabric_categories/
const UPDATE = /update fabrics/
const UNLINK = /delete from fabric_categories/
const DELETE = /delete from fabrics/
const FREE_ALLOCATIONS = /delete from allocations a/
const TOUCH_PROJECTS = /update projects set updated_at/
const TRIM_ALLOCATIONS = /update allocations a set qty = a\.qty_deducted/

const send = (path: string, options?: Parameters<typeof apiRequest>[1]) => handler.fetch(apiRequest(path, options))

beforeEach(() => {
  fake.reset()
  fake.on(SELECT, [fabricRow()])
  fake.on(COUNT_FABRICS, [{ n: 11 }])
  fake.on(COUNT_CATEGORIES, [{ n: 6 }])
  fake.on(FIND_CATEGORIES, [])
  fake.on(INSERT_CATEGORIES, [])
  fake.on(INSERT_FABRIC, [{ id: NEW_ID }])
  fake.on(LINK, [])
  fake.on(UPDATE, [{ id: ID }])
  fake.on(UNLINK, [])
  fake.on(DELETE, [{ id: ID }])
  fake.on(FREE_ALLOCATIONS, [])
  fake.on(TRIM_ALLOCATIONS, [])
  fake.on(TOUCH_PROJECTS, [])
})

describe('signed out and cross-site', () => {
  it.each(['GET', 'POST', 'PUT', 'DELETE'])('%s without a session → 401 and no database work', async (method) => {
    const res = await send(`/api/fabrics?id=${ID}`, { method, user: null, body: method === 'GET' ? undefined : yardage })
    expect(res.status).toBe(401)
    expect(fake.calls).toHaveLength(0)
  })

  it.each(['POST', 'PUT', 'DELETE'])('%s from another origin → 403', async (method) => {
    const res = await send(`/api/fabrics?id=${ID}`, { method, origin: 'https://evil.example', body: yardage })
    expect(res.status).toBe(403)
    expect(fake.calls).toHaveLength(0)
  })

  it('PATCH → 405', async () => {
    expect((await send('/api/fabrics', { method: 'PATCH', body: {} })).status).toBe(405)
  })
})

describe('GET', () => {
  it('lists her fabrics with categories, scoped to her id', async () => {
    const res = await send('/api/fabrics')
    expect(res.status).toBe(200)
    expect((await readBody(res)).data).toEqual([
      {
        id: ID,
        kind: 'yardage',
        precutType: null,
        name: 'Red gingham',
        fabricType: 'Cotton',
        qty: 0.75,
        collection: null,
        maker: null,
        notes: null,
        dateAdded: '2025-12-02',
        categories: [{ id: XMAS, name: 'Christmas' }],
        spokenFor: 0,
        projectNames: [],
        available: 0.75,
        overCommitted: false,
        updatedAt: '2026-11-30T15:00:00.000Z',
      },
    ])
    const [call] = fake.calls
    expect(call.params).toEqual([MOM])
    expect(call.text).toMatch(/where f\.user_id = \$1/)
    expect(call.text).toMatch(/json_agg/)
    expect(call.text).toMatch(/order by f\.date_added desc/)
    expect(call.text).toMatch(/f\.spoken_for, f\.project_names/)
  })

  it('gets one fabric by id', async () => {
    const res = await send(`/api/fabrics?id=${ID}`)
    expect(res.status).toBe(200)
    expect((await readBody(res)).data).toMatchObject({ id: ID, qty: 0.75 })
    expect(fake.calls[0].params).toEqual([MOM, ID])
  })

  it('another user’s fabric → 404', async () => {
    fake.on(SELECT, [])
    const res = await send(`/api/fabrics?id=${ID}`)
    expect(res.status).toBe(404)
  })

  it.each(['not-a-uuid', '', "1' or '1'='1"])('a bad id (%j) → 404 without touching the database', async (id) => {
    const res = await send(`/api/fabrics?id=${encodeURIComponent(id)}`)
    expect(res.status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })
})

describe('POST', () => {
  it('creates a fabric for the session user (ignoring user_id in the body) → 201', async () => {
    fake.on(SELECT, [fabricRow({ id: NEW_ID, name: 'Navy flannel', qty: '3.000', categories: [] })])
    const res = await send('/api/fabrics', { method: 'POST', body: { ...yardage, user_id: 'someone-else' } })
    expect(res.status).toBe(201)
    expect((await readBody(res)).data).toMatchObject({ id: NEW_ID, name: 'Navy flannel', qty: 3 })
    const [insert] = fake.callsTo(INSERT_FABRIC)
    expect(insert.params).toEqual([MOM, 'yardage', null, 'Navy flannel', null, 3, null, null, null, '2026-11-30'])
    expect(fake.callsTo(LINK)).toHaveLength(0)
  })

  it('uses dateAdded over today', async () => {
    await send('/api/fabrics', { method: 'POST', body: { ...yardage, dateAdded: '2026-03-05' } })
    expect(fake.callsTo(INSERT_FABRIC)[0].params.at(-1)).toBe('2026-03-05')
  })

  it('without dateAdded or today → 400 on dateAdded', async () => {
    const res = await send('/api/fabrics', { method: 'POST', body: { ...yardage, today: undefined } })
    expect(res.status).toBe(400)
    expect((await readBody(res)).fieldErrors).toHaveProperty('dateAdded')
    expect(fake.callsTo(INSERT_FABRIC)).toHaveLength(0)
  })

  it('a precut with a fraction → 400 on qty', async () => {
    const res = await send('/api/fabrics', { method: 'POST', body: { kind: 'precut', precutType: 'Charm Pack', qty: '1 1/2', today: '2026-11-30' } })
    expect(res.status).toBe(400)
    expect((await readBody(res)).fieldErrors).toHaveProperty('qty')
    expect(fake.calls).toHaveLength(0)
  })

  it('yardage without a name → 400 on name', async () => {
    const res = await send('/api/fabrics', { method: 'POST', body: { ...yardage, name: ' ' } })
    expect(res.status).toBe(400)
    expect((await readBody(res)).fieldErrors).toHaveProperty('name')
  })

  it('a body that isn’t JSON → 400', async () => {
    const req = new Request('http://localhost:3000/api/fabrics', {
      method: 'POST',
      headers: { 'x-test-user': MOM, origin: 'http://localhost:3000', 'content-type': 'application/json' },
      body: '{nope',
    })
    expect((await handler.fetch(req)).status).toBe(400)
  })

  it('creates missing categories on the fly and links them all', async () => {
    let found: { id: string; key: string }[] = [{ id: XMAS, key: 'christmas' }]
    fake.on(FIND_CATEGORIES, () => found)
    fake.on(INSERT_CATEGORIES, () => {
      found = [...found, { id: FALL, key: 'fall' }]
      return []
    })
    const res = await send('/api/fabrics', { method: 'POST', body: { ...yardage, categoryNames: ['christmas', 'Fall', 'FALL'] } })
    expect(res.status).toBe(201)
    expect(fake.callsTo(FIND_CATEGORIES)[0].params).toEqual([MOM, ['christmas', 'fall']])
    expect(fake.callsTo(INSERT_CATEGORIES)[0].params).toEqual([MOM, ['Fall']])
    expect(fake.callsTo(LINK)[0].params).toEqual([NEW_ID, [XMAS, FALL]])
  })

  it('doesn’t create categories that already exist', async () => {
    fake.on(FIND_CATEGORIES, [{ id: XMAS, key: 'christmas' }])
    await send('/api/fabrics', { method: 'POST', body: { ...yardage, categoryNames: ['Christmas'] } })
    expect(fake.callsTo(INSERT_CATEGORIES)).toHaveLength(0)
    expect(fake.callsTo(COUNT_CATEGORIES)).toHaveLength(0)
  })

  it('the 5,001st fabric → 400 with a plain message, nothing inserted', async () => {
    fake.on(COUNT_FABRICS, [{ n: 5000 }])
    const res = await send('/api/fabrics', { method: 'POST', body: yardage })
    expect(res.status).toBe(400)
    expect((await readBody(res)).error).toBe("You've reached the limit of 5,000 fabrics.")
    expect(fake.callsTo(INSERT_FABRIC)).toHaveLength(0)
  })

  it('the 5,000th fabric is allowed', async () => {
    fake.on(COUNT_FABRICS, [{ n: 4999 }])
    expect((await send('/api/fabrics', { method: 'POST', body: yardage })).status).toBe(201)
  })

  it('new categories past 100 → 400, counted with the ones being added', async () => {
    fake.on(COUNT_CATEGORIES, [{ n: 99 }])
    const res = await send('/api/fabrics', { method: 'POST', body: { ...yardage, categoryNames: ['Spring', 'Summer'] } })
    expect(res.status).toBe(400)
    expect((await readBody(res)).error).toBe("You've reached the limit of 100 categories.")
    expect(fake.callsTo(INSERT_CATEGORIES)).toHaveLength(0)
  })
})

describe('PUT', () => {
  it('updates her fabric and replaces its categories', async () => {
    fake.on(FIND_CATEGORIES, [{ id: FALL, key: 'fall' }])
    const res = await send(`/api/fabrics?id=${ID}`, { method: 'PUT', body: { ...yardage, categoryNames: ['Fall'] } })
    expect(res.status).toBe(200)
    const [update] = fake.callsTo(UPDATE)
    expect(update.params.slice(0, 2)).toEqual([MOM, ID])
    expect(update.text).toMatch(/where id = \$2 and user_id = \$1/)
    // dateAdded left out → keep the saved date (today is not used on an edit)
    expect(update.params.at(-1)).toBeNull()
    expect(fake.callsTo(UNLINK)[0].params).toEqual([ID])
    expect(fake.callsTo(LINK)[0].params).toEqual([ID, [FALL]])
  })

  it('clears every category when the list is empty', async () => {
    await send(`/api/fabrics?id=${ID}`, { method: 'PUT', body: { ...yardage, categoryNames: [] } })
    expect(fake.callsTo(UNLINK)).toHaveLength(1)
    expect(fake.callsTo(LINK)).toHaveLength(0)
  })

  it('another user’s fabric → 404, categories untouched', async () => {
    fake.on(UPDATE, [])
    const res = await send(`/api/fabrics?id=${ID}`, { method: 'PUT', body: yardage })
    expect(res.status).toBe(404)
    expect(fake.callsTo(UNLINK)).toHaveLength(0)
  })

  it('a non-UUID id → 404', async () => {
    const res = await send('/api/fabrics?id=f1', { method: 'PUT', body: yardage })
    expect(res.status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })

  it('invalid input → 400', async () => {
    const res = await send(`/api/fabrics?id=${ID}`, { method: 'PUT', body: { ...yardage, qty: 'lots' } })
    expect(res.status).toBe(400)
  })
})

describe('DELETE', () => {
  it('deletes her fabric', async () => {
    const res = await send(`/api/fabrics?id=${ID}`, { method: 'DELETE', body: {} })
    expect(res.status).toBe(200)
    expect((await readBody(res)).data).toEqual({ id: ID })
    expect(fake.callsTo(DELETE)[0].params).toEqual([ID, MOM])
    expect(fake.callsTo(TOUCH_PROJECTS)).toHaveLength(0)
  })

  it('takes it off unfinished projects only (scoped to her), and marks those projects changed', async () => {
    const P1 = '33333333-3333-4333-8333-333333333333'
    fake.on(FREE_ALLOCATIONS, [{ project_id: P1 }, { project_id: P1 }])
    const res = await send(`/api/fabrics?id=${ID}`, { method: 'DELETE', body: {} })
    expect(res.status).toBe(200)
    const [free] = fake.callsTo(FREE_ALLOCATIONS)
    expect(free.params).toEqual([ID, MOM])
    expect(free.text).toMatch(/p\.status <> 'finished'/)
    expect(free.text).toMatch(/p\.user_id = \$2/)
    // Rows Finish already deducted stay as history, even on a project moved back to in progress.
    expect(free.text).toMatch(/a\.qty_deducted is null/)
    expect(fake.callsTo(TOUCH_PROJECTS)[0].params).toEqual([[P1], MOM])
    // Assignments go first, then the fabric (finished projects keep theirs, set null by the foreign key).
    expect(fake.calls.findIndex((c) => FREE_ALLOCATIONS.test(c.text))).toBeLessThan(fake.calls.findIndex((c) => DELETE.test(c.text)))
  })

  it('a partly deducted row (more set aside after moving back to in progress) keeps only what was used', async () => {
    const P2 = '44444444-4444-4444-8444-444444444444'
    fake.on(TRIM_ALLOCATIONS, [{ project_id: P2 }])
    await send(`/api/fabrics?id=${ID}`, { method: 'DELETE', body: {} })
    const [trim] = fake.callsTo(TRIM_ALLOCATIONS)
    expect(trim.params).toEqual([ID, MOM])
    expect(trim.text).toMatch(/a\.qty > a\.qty_deducted/)
    expect(trim.text).toMatch(/p\.status <> 'finished'/)
    expect(fake.callsTo(TOUCH_PROJECTS)[0].params).toEqual([[P2], MOM])
    expect(fake.calls.findIndex((c) => TRIM_ALLOCATIONS.test(c.text))).toBeLessThan(fake.calls.findIndex((c) => DELETE.test(c.text)))
  })

  it('another user’s fabric → 404', async () => {
    fake.on(DELETE, [])
    expect((await send(`/api/fabrics?id=${ID}`, { method: 'DELETE', body: {} })).status).toBe(404)
  })

  it('a non-UUID id → 404', async () => {
    expect((await send('/api/fabrics?id=123', { method: 'DELETE', body: {} })).status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })
})
