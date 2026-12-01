import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest, fake, MOM, readBody } from './helpers.js'
import { happyDb, K2, P1, SQL } from './projectFixtures.js'

vi.mock('../_lib/env.js', async () => (await import('./helpers.js')).mockEnvModule())
vi.mock('../_lib/auth.js', async () => (await import('./helpers.js')).mockAuthModule())
vi.mock('../_lib/db.js', async (importOriginal) => (await import('./helpers.js')).mockDbModule(importOriginal))

const { default: handler } = await import('../components.js')

const send = (path: string, options?: Parameters<typeof apiRequest>[1]) => handler.fetch(apiRequest(path, options))
const add = (body: Record<string, unknown>) => send('/api/components', { method: 'POST', body: { projectId: P1, unit: 'yards', ...body } })
const change = (body: Record<string, unknown>) => send(`/api/components?id=${K2}`, { method: 'PUT', body: { unit: 'yards', ...body } })

beforeEach(happyDb)

describe('signed out, cross-site and bad ids', () => {
  it.each([
    ['POST', '/api/components'],
    ['PUT', `/api/components?id=${K2}`],
    ['DELETE', `/api/components?id=${K2}`],
  ])('%s without a session → 401', async (method, path) => {
    expect((await send(path, { method, user: null, body: { projectId: P1, component: 'border', unit: 'yards' } })).status).toBe(401)
    expect(fake.calls).toHaveLength(0)
  })

  it('a write from another origin → 403', async () => {
    expect((await send('/api/components', { method: 'POST', origin: 'https://evil.example', body: {} })).status).toBe(403)
  })

  it('GET → 405', async () => {
    expect((await send('/api/components')).status).toBe(405)
  })

  it.each([undefined, 'p1', 42])('POST with projectId %j → 404, no database work', async (projectId) => {
    expect((await add({ projectId, component: 'border' })).status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })

  it.each(['PUT', 'DELETE'])('%s with a non-UUID id → 404', async (method) => {
    expect((await send('/api/components?id=k1', { method, body: { unit: 'yards' } })).status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })
})

describe('POST: add an item', () => {
  it('adds an item the type allows, at the end, and returns the whole project → 201', async () => {
    const res = await add({ component: 'border', qtyNeeded: '3/4' })
    expect(res.status).toBe(201)
    expect((await readBody(res)).data).toMatchObject({ id: P1, components: expect.any(Array), fabrics: expect.any(Array) })
    expect(fake.callsTo(SQL.lockProject)[0].params).toEqual([P1, MOM])
    expect(fake.callsTo(SQL.lockProject)[0].text).toMatch(/for update/)
    const [, components, , required, , needed, order] = fake.callsTo(SQL.insertComponents)[0].params
    expect([components, required, needed, order]).toEqual([['border'], [false], [0.75], [2]])
    expect(fake.callsTo(SQL.touch)[0].params).toEqual([P1])
  })

  it('a required item put back is required again', async () => {
    await add({ component: 'backing' })
    expect(fake.callsTo(SQL.insertComponents)[0].params[3]).toEqual([true])
  })

  it('an item the type doesn’t have → 400', async () => {
    const res = await add({ component: 'zipper', unit: 'each' })
    expect(res.status).toBe(400)
    expect((await readBody(res)).fieldErrors?.component).toEqual(['A quilt doesn’t have zipper.'])
    expect(fake.callsTo(SQL.insertComponents)).toHaveLength(0)
  })

  it('the same item twice → 400; "other" can repeat on a bag', async () => {
    fake.on(SQL.countItems, [{ n: 4, has_it: true, next_sort: 4 }])
    expect((await add({ component: 'border' })).status).toBe(400)
    fake.on(SQL.lockProject, [{ type: 'bag', status: 'planned' }])
    expect((await add({ component: 'other', label: 'Handles', unit: 'each' })).status).toBe(201)
    expect(fake.callsTo(SQL.insertComponents)[0].params[2]).toEqual(['Handles'])
  })

  it('a duplicate that slips past the check (unique index) → 400, not 500', async () => {
    fake.on(SQL.insertComponents, () => {
      throw Object.assign(new Error('duplicate key'), { code: '23505' })
    })
    expect((await add({ component: 'border' })).status).toBe(400)
  })

  it('the 50th item is allowed; the 51st → 400', async () => {
    fake.on(SQL.countItems, [{ n: 49, has_it: false, next_sort: 49 }])
    expect((await add({ component: 'border' })).status).toBe(201)
    fake.on(SQL.countItems, [{ n: 50, has_it: false, next_sort: 50 }])
    const res = await add({ component: 'border' })
    expect(res.status).toBe(400)
    expect((await readBody(res)).error).toBe("You've reached the limit of 50 items in a project.")
  })

  it('another user’s project → 404', async () => {
    fake.on(SQL.lockProject, [])
    expect((await add({ component: 'border' })).status).toBe(404)
  })

  it('a finished project → 409', async () => {
    fake.on(SQL.lockProject, [{ type: 'quilt', status: 'finished' }])
    expect((await add({ component: 'border' })).status).toBe(409)
    expect(fake.callsTo(SQL.insertComponents)).toHaveLength(0)
  })
})

describe('PUT: change an item', () => {
  it('saves the amount and unit, owned through her project', async () => {
    const res = await change({ qtyNeeded: '1 1/2', unit: 'yards', label: 'ignored' })
    expect(res.status).toBe(200)
    expect(fake.callsTo(SQL.updateComponent)[0].params).toEqual([K2, null, 'yards', 1.5])
    const [lock] = fake.callsTo(SQL.lockComponent)
    expect(lock.params).toEqual([K2, MOM])
    expect(lock.text).toMatch(/p\.user_id = \$2/)
    expect(fake.callsTo(SQL.touch)[0].params).toEqual([P1])
  })

  it('an "other" item keeps its name; a blank amount clears it', async () => {
    fake.on(SQL.lockComponent, [{ project_id: P1, status: 'planned', component: 'other' }])
    await change({ label: 'Handles', qtyNeeded: '', unit: 'each' })
    expect(fake.callsTo(SQL.updateComponent)[0].params).toEqual([K2, 'Handles', 'each', null])
  })

  it('a bad amount → 400', async () => {
    expect((await change({ qtyNeeded: 'lots' })).status).toBe(400)
    expect(fake.calls).toHaveLength(0)
  })

  it('another user’s item → 404; a finished project’s item → 409', async () => {
    fake.on(SQL.lockComponent, [])
    expect((await change({ qtyNeeded: 1 })).status).toBe(404)
    fake.on(SQL.lockComponent, [{ project_id: P1, status: 'finished', component: 'backing' }])
    expect((await change({ qtyNeeded: 1 })).status).toBe(409)
    expect(fake.callsTo(SQL.updateComponent)).toHaveLength(0)
  })
})

describe('DELETE: remove an item', () => {
  it('removes it (its fabric is free again) and returns the project', async () => {
    const res = await send(`/api/components?id=${K2}`, { method: 'DELETE', body: {} })
    expect(res.status).toBe(200)
    expect(fake.callsTo(SQL.deleteComponent)[0].params).toEqual([K2])
    expect((await readBody(res)).data).toMatchObject({ id: P1 })
  })

  it('another user’s item → 404; a finished project’s → 409', async () => {
    fake.on(SQL.lockComponent, [])
    expect((await send(`/api/components?id=${K2}`, { method: 'DELETE', body: {} })).status).toBe(404)
    fake.on(SQL.lockComponent, [{ project_id: P1, status: 'finished', component: 'backing' }])
    expect((await send(`/api/components?id=${K2}`, { method: 'DELETE', body: {} })).status).toBe(409)
    expect(fake.callsTo(SQL.deleteComponent)).toHaveLength(0)
  })
})
