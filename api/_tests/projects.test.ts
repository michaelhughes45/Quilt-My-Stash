import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest, fake, MOM, readBody } from './helpers.js'
import { F1, happyDb, P1, projectRow, SQL } from './projectFixtures.js'

vi.mock('../_lib/env.js', async () => (await import('./helpers.js')).mockEnvModule())
vi.mock('../_lib/auth.js', async () => (await import('./helpers.js')).mockAuthModule())
vi.mock('../_lib/db.js', async (importOriginal) => (await import('./helpers.js')).mockDbModule(importOriginal))

const { default: handler } = await import('../projects.js')

const send = (path: string, options?: Parameters<typeof apiRequest>[1]) => handler.fetch(apiRequest(path, options))

const TODAY = '2026-12-01'
const newQuilt = {
  name: 'Baby Bear Quilt',
  type: 'quilt',
  finishedSize: '40" x 40"',
  blockSize: '8"',
  components: [
    { component: 'precut_yardage', unit: 'precuts', qtyNeeded: '6' },
    { component: 'backing', unit: 'yards', qtyNeeded: '1 3/4' },
    { component: 'binding', unit: 'yards', qtyNeeded: '' },
    { component: 'batting', unit: 'yards', qtyNeeded: 1.5 },
  ],
}
const info = { name: 'Sunrise Lap Quilt', type: 'quilt', finishedSize: '60" x 72"', blockSize: '12"', today: TODAY }

beforeEach(happyDb)

describe('signed out, cross-site and bad ids', () => {
  it.each(['GET', 'POST', 'PUT', 'DELETE'])('%s without a session → 401 and no database work', async (method) => {
    const res = await send(`/api/projects?id=${P1}`, { method, user: null, body: method === 'GET' ? undefined : newQuilt })
    expect(res.status).toBe(401)
    expect(fake.calls).toHaveLength(0)
  })

  it.each(['POST', 'PUT', 'DELETE'])('%s from another origin → 403', async (method) => {
    const res = await send(`/api/projects?id=${P1}`, { method, origin: 'https://evil.example', body: newQuilt })
    expect(res.status).toBe(403)
    expect(fake.calls).toHaveLength(0)
  })

  it.each(['GET', 'PUT', 'DELETE'])('%s with a non-UUID id → 404, no database work', async (method) => {
    const res = await send('/api/projects?id=p1', { method, body: method === 'GET' ? undefined : { ...info, status: 'planned' } })
    expect(res.status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })
})

describe('GET', () => {
  it('lists every card in one query, scoped to her, with progress and still-need labels', async () => {
    const res = await send('/api/projects')
    expect(res.status).toBe(200)
    const [card] = (await readBody(res)).data as Record<string, unknown>[]
    expect(card).toMatchObject({
      id: P1,
      name: 'Sunrise Lap Quilt',
      status: 'in_progress',
      finishedSize: '60" x 72"',
      dateStarted: '2026-09-14',
      progress: { covered: 1, total: 2 },
      stillNeedLabels: ['Backing'],
      updatedAt: '2026-11-12T12:00:00.000Z',
    })
    expect(card).not.toHaveProperty('fabrics')
    expect(fake.calls).toHaveLength(1)
    expect(fake.calls[0].params).toEqual([MOM])
    expect(fake.calls[0].text).toMatch(/order by p\.updated_at desc/)
  })

  it('one project with the fabrics set aside for it (her fabrics only)', async () => {
    const res = await send(`/api/projects?id=${P1}`)
    expect(res.status).toBe(200)
    const data = (await readBody(res)).data as { fabrics: { id: string; spokenFor: number }[] }
    expect(data.fabrics).toEqual([expect.objectContaining({ id: F1, spokenFor: 2, projectNames: ['Sunrise Lap Quilt'] })])
    expect(fake.callsTo(SQL.selectProject)[0].params).toEqual([MOM, P1])
    expect(fake.callsTo(SQL.fabricsById)[0].params).toEqual([MOM, [F1]])
  })

  it('a project with no fabric set aside skips the fabric query', async () => {
    fake.on(SQL.selectProject, [projectRow({ components: [] })])
    const data = (await readBody(await send(`/api/projects?id=${P1}`))).data as { fabrics: unknown[] }
    expect(data.fabrics).toEqual([])
    expect(fake.callsTo(SQL.fabricsById)).toHaveLength(0)
  })

  it('another user’s project → 404', async () => {
    fake.on(SQL.selectProject, [])
    expect((await send(`/api/projects?id=${P1}`)).status).toBe(404)
  })
})

describe('POST', () => {
  it('creates a planned project and its items for the session user → 201', async () => {
    const res = await send('/api/projects', { method: 'POST', body: { ...newQuilt, user_id: 'someone-else', status: 'finished' } })
    expect(res.status).toBe(201)
    expect(fake.callsTo(SQL.insertProject)[0].params).toEqual([MOM, 'Baby Bear Quilt', 'quilt', '40" x 40"', '8"'])
    expect(fake.callsTo(SQL.insertProject)[0].text).not.toMatch(/status/)
    const [, components, labels, required, units, needed, order] = fake.callsTo(SQL.insertComponents)[0].params
    expect(components).toEqual(['precut_yardage', 'backing', 'binding', 'batting'])
    expect(labels).toEqual([null, null, null, null])
    expect(required).toEqual([true, true, false, true])
    expect(units).toEqual(['precuts', 'yards', 'yards', 'yards'])
    expect(needed).toEqual([6, 1.75, null, 1.5])
    expect(order).toEqual([0, 1, 2, 3])
  })

  it('missing a required item → 400 with the reason, nothing saved', async () => {
    const res = await send('/api/projects', { method: 'POST', body: { ...newQuilt, components: newQuilt.components.slice(1) } })
    expect(res.status).toBe(400)
    expect((await readBody(res)).fieldErrors?.components).toEqual(['A quilt needs precut / yardage.'])
    expect(fake.calls).toHaveLength(0)
  })

  it('an item the type doesn’t have → 400', async () => {
    const res = await send('/api/projects', { method: 'POST', body: { ...newQuilt, components: [...newQuilt.components, { component: 'zipper', unit: 'each' }] } })
    expect(res.status).toBe(400)
    expect((await readBody(res)).fieldErrors?.components).toEqual(['A quilt doesn’t have zipper.'])
  })

  it('the 500th project is allowed; the 501st → 400 with a plain message', async () => {
    fake.on(SQL.countProjects, [{ n: 499 }])
    expect((await send('/api/projects', { method: 'POST', body: newQuilt })).status).toBe(201)
    fake.on(SQL.countProjects, [{ n: 500 }])
    const res = await send('/api/projects', { method: 'POST', body: newQuilt })
    expect(res.status).toBe(400)
    expect((await readBody(res)).error).toBe("You've reached the limit of 500 projects.")
  })
})

describe('PUT: status and automatic dates', () => {
  const put = (body: Record<string, unknown>) => send(`/api/projects?id=${P1}`, { method: 'PUT', body: { ...info, ...body } })
  const savedDates = () => fake.callsTo(SQL.updateProject)[0].params.slice(6, 9)

  it('Start: planned → in progress sets date started to the browser’s today', async () => {
    expect((await put({ status: 'in_progress' })).status).toBe(200)
    expect(savedDates()).toEqual(['in_progress', TODAY, null])
    expect(fake.callsTo(SQL.lockProjectForEdit)[0].params).toEqual([P1, MOM])
  })

  it('back to planned clears date started', async () => {
    fake.on(SQL.lockProjectForEdit, [{ status: 'in_progress', date_started: '2026-09-14', date_finished: null }])
    await put({ status: 'planned', dateStarted: '2026-09-14' })
    expect(savedDates()).toEqual(['planned', null, null])
  })

  it('a finished project moved back to in progress loses its finish date', async () => {
    fake.on(SQL.lockProjectForEdit, [{ status: 'finished', date_started: '2026-05-02', date_finished: '2026-08-20' }])
    await put({ status: 'in_progress' })
    expect(savedDates()).toEqual(['in_progress', '2026-05-02', null])
  })

  it('hand-edited dates on a finished project are kept', async () => {
    fake.on(SQL.lockProjectForEdit, [{ status: 'finished', date_started: '2026-05-02', date_finished: '2026-08-20' }])
    await put({ status: 'finished', dateStarted: '2025-04-01', dateFinished: '2025-05-01' })
    expect(savedDates()).toEqual(['finished', '2025-04-01', '2025-05-01'])
  })

  it('finishing here is refused (Finish project takes fabric out of the stash)', async () => {
    const res = await put({ status: 'finished' })
    expect(res.status).toBe(400)
    expect((await readBody(res)).fieldErrors?.status?.[0]).toMatch(/Finish project/)
    expect(fake.callsTo(SQL.updateProject)).toHaveLength(0)
  })

  it('a finish date before the start → 400 on dateFinished', async () => {
    fake.on(SQL.lockProjectForEdit, [{ status: 'finished', date_started: '2026-05-02', date_finished: '2026-08-20' }])
    const res = await put({ status: 'finished', dateFinished: '2026-04-01' })
    expect(res.status).toBe(400)
    expect((await readBody(res)).fieldErrors?.dateFinished).toBeDefined()
  })

  it('needs today', async () => {
    expect((await put({ status: 'in_progress', today: undefined })).status).toBe(400)
  })

  it('another user’s project → 404', async () => {
    fake.on(SQL.lockProjectForEdit, [])
    expect((await put({ status: 'in_progress' })).status).toBe(404)
    expect(fake.callsTo(SQL.updateProject)).toHaveLength(0)
  })

  it('updates the info, scoped to her, and drops a bag’s block size', async () => {
    await put({ status: 'planned', type: 'bag', blockSize: '6"' })
    const [id, user, name, type, size, block] = fake.callsTo(SQL.updateProject)[0].params
    expect([id, user, name, type, size, block]).toEqual([P1, MOM, 'Sunrise Lap Quilt', 'bag', '60" x 72"', null])
    expect(fake.callsTo(SQL.updateProject)[0].text).toMatch(/where id = \$1 and user_id = \$2/)
  })
})

describe('DELETE', () => {
  it('deletes her project (items and assignments go with it)', async () => {
    const res = await send(`/api/projects?id=${P1}`, { method: 'DELETE', body: {} })
    expect(res.status).toBe(200)
    expect((await readBody(res)).data).toEqual({ id: P1 })
    expect(fake.callsTo(SQL.deleteProject)[0].params).toEqual([P1, MOM])
  })

  it('another user’s project → 404', async () => {
    fake.on(SQL.deleteProject, [])
    expect((await send(`/api/projects?id=${P1}`, { method: 'DELETE', body: {} })).status).toBe(404)
  })
})
