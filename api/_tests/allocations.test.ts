import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest, fake, MOM, readBody } from './helpers.js'
import { A1, F7, happyDb, K2, P1, SQL } from './projectFixtures.js'

vi.mock('../_lib/env.js', async () => (await import('./helpers.js')).mockEnvModule())
vi.mock('../_lib/auth.js', async () => (await import('./helpers.js')).mockAuthModule())
vi.mock('../_lib/db.js', async (importOriginal) => (await import('./helpers.js')).mockDbModule(importOriginal))

const { default: handler } = await import('../allocations.js')

const send = (path: string, options?: Parameters<typeof apiRequest>[1]) => handler.fetch(apiRequest(path, options))
const assign = (body: Record<string, unknown>) =>
  send('/api/allocations', { method: 'POST', body: { componentId: K2, fabricId: F7, qty: '1/2', ...body } })
const change = (qty: unknown) => send(`/api/allocations?id=${A1}`, { method: 'PUT', body: { qty } })

beforeEach(happyDb)

describe('signed out, cross-site and bad ids', () => {
  it.each([
    ['POST', '/api/allocations'],
    ['PUT', `/api/allocations?id=${A1}`],
    ['DELETE', `/api/allocations?id=${A1}`],
  ])('%s without a session → 401', async (method, path) => {
    expect((await send(path, { method, user: null, body: { componentId: K2, fabricId: F7, qty: 1 } })).status).toBe(401)
    expect(fake.calls).toHaveLength(0)
  })

  it('a write from another origin → 403', async () => {
    expect((await send('/api/allocations', { method: 'POST', origin: 'https://evil.example', body: {} })).status).toBe(403)
  })

  it.each([
    [{ componentId: 'k2' }],
    [{ fabricId: 'f7' }],
    [{ componentId: undefined }],
  ])('POST with %j → 404, no database work', async (ids) => {
    expect((await assign(ids)).status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })

  it.each(['PUT', 'DELETE'])('%s with a non-UUID id → 404', async (method) => {
    expect((await send('/api/allocations?id=a1', { method, body: { qty: 1 } })).status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })
})

describe('POST: assign fabric', () => {
  it('sets her fabric aside for her item and returns the project → 201', async () => {
    const res = await assign({})
    expect(res.status).toBe(201)
    expect((await readBody(res)).data).toMatchObject({ id: P1 })
    expect(fake.callsTo(SQL.lockComponent)[0].params).toEqual([K2, MOM])
    expect(fake.callsTo(SQL.findFabric)[0].params).toEqual([F7, MOM])
    expect(fake.callsTo(SQL.insertAllocation)[0].params).toEqual([K2, F7, 0.5, 9999])
    expect(fake.callsTo(SQL.touch)[0].params).toEqual([P1])
  })

  it('more than she has is allowed (the fabric shows as short)', async () => {
    expect((await assign({ qty: 40 })).status).toBe(201)
    expect(fake.callsTo(SQL.insertAllocation)[0].params[2]).toBe(40)
  })

  it('the same fabric again adds to what is set aside', async () => {
    await assign({})
    expect(fake.callsTo(SQL.insertAllocation)[0].text).toMatch(/on conflict \(component_id, fabric_id\) do update\s+set qty = allocations\.qty \+ excluded\.qty/)
  })

  it('adding past 9,999 → 400', async () => {
    fake.on(SQL.insertAllocation, [])
    const res = await assign({ qty: 9000 })
    expect(res.status).toBe(400)
    expect((await readBody(res)).fieldErrors?.qty).toBeDefined()
  })

  it('another user’s fabric → 404, nothing saved', async () => {
    fake.on(SQL.findFabric, [])
    const res = await assign({})
    expect(res.status).toBe(404)
    expect((await readBody(res)).error).toBe('That fabric wasn’t found.')
    expect(fake.callsTo(SQL.insertAllocation)).toHaveLength(0)
  })

  it('a fabric deleted by another request in the meantime → 404, not 500', async () => {
    fake.on(SQL.insertAllocation, () => {
      throw Object.assign(new Error('violates foreign key'), { code: '23503' })
    })
    expect((await assign({})).status).toBe(404)
  })

  it('another user’s item → 404, the fabric isn’t even looked up', async () => {
    fake.on(SQL.lockComponent, [])
    expect((await assign({})).status).toBe(404)
    expect(fake.callsTo(SQL.findFabric)).toHaveLength(0)
  })

  it('a finished project → 409', async () => {
    fake.on(SQL.lockComponent, [{ project_id: P1, status: 'finished', component: 'backing' }])
    expect((await assign({})).status).toBe(409)
    expect(fake.callsTo(SQL.insertAllocation)).toHaveLength(0)
  })

  it.each([[0], ['0'], [-1], ['some']])('qty %j → 400', async (qty) => {
    expect((await assign({ qty })).status).toBe(400)
    expect(fake.calls).toHaveLength(0)
  })

  it('a precut is set aside in whole packs', async () => {
    fake.on(SQL.findFabric, [{ kind: 'precut' }])
    expect((await assign({ qty: '1/2' })).status).toBe(400)
    expect((await assign({ qty: 2 })).status).toBe(201)
  })
})

describe('PUT: change the amount', () => {
  it('saves the new amount, owned through her project', async () => {
    const res = await change('1 1/4')
    expect(res.status).toBe(200)
    expect(fake.callsTo(SQL.updateAllocation)[0].params).toEqual([A1, 1.25])
    const [lock] = fake.callsTo(SQL.lockAllocation)
    expect(lock.params).toEqual([A1, MOM])
    expect(lock.text).toMatch(/p\.user_id = \$2/)
  })

  it('whole packs for a precut', async () => {
    fake.on(SQL.lockAllocation, [{ project_id: P1, status: 'in_progress', kind: 'precut' }])
    expect((await change('1 1/2')).status).toBe(400)
  })

  it('another user’s → 404; a finished project’s → 409; 0 → 400', async () => {
    expect((await change(0)).status).toBe(400)
    fake.on(SQL.lockAllocation, [])
    expect((await change(1)).status).toBe(404)
    fake.on(SQL.lockAllocation, [{ project_id: P1, status: 'finished', kind: 'yardage' }])
    expect((await change(1)).status).toBe(409)
    expect(fake.callsTo(SQL.updateAllocation)).toHaveLength(0)
  })
})

describe('DELETE: put it back in the stash', () => {
  it('removes the assignment and returns the project', async () => {
    const res = await send(`/api/allocations?id=${A1}`, { method: 'DELETE', body: {} })
    expect(res.status).toBe(200)
    expect(fake.callsTo(SQL.deleteAllocation)[0].params).toEqual([A1])
  })

  it('another user’s → 404; a finished project’s → 409', async () => {
    fake.on(SQL.lockAllocation, [])
    expect((await send(`/api/allocations?id=${A1}`, { method: 'DELETE', body: {} })).status).toBe(404)
    fake.on(SQL.lockAllocation, [{ project_id: P1, status: 'finished', kind: null }])
    expect((await send(`/api/allocations?id=${A1}`, { method: 'DELETE', body: {} })).status).toBe(409)
    expect(fake.callsTo(SQL.deleteAllocation)).toHaveLength(0)
  })
})
