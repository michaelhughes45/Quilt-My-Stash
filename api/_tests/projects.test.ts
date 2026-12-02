import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest, fake, MOM, readBody } from './helpers.js'
import { A1, F1, happyDb, P1, projectRow, SQL } from './projectFixtures.js'

vi.mock('../_lib/env.js', async () => (await import('./helpers.js')).mockEnvModule())
vi.mock('../_lib/auth.js', async () => (await import('./helpers.js')).mockAuthModule())
vi.mock('../_lib/db.js', async (importOriginal) => (await import('./helpers.js')).mockDbModule(importOriginal))
vi.mock('../_lib/blob.js', () => ({ listBlobPaths: vi.fn(async () => []), deleteBlobs: vi.fn(async () => {}) }))

const { default: handler } = await import('../projects.js')
const blob = await import('../_lib/blob.js')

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
  beforeEach(() => vi.clearAllMocks())

  it('deletes her project (items and assignments go with it)', async () => {
    const res = await send(`/api/projects?id=${P1}`, { method: 'DELETE', body: {} })
    expect(res.status).toBe(200)
    expect((await readBody(res)).data).toEqual({ id: P1 })
    expect(fake.callsTo(SQL.deleteProject)[0].params).toEqual([P1, MOM])
  })

  it('another user’s project → 404, and its photo files are never touched', async () => {
    fake.on(SQL.ownProject, [])
    expect((await send(`/api/projects?id=${P1}`, { method: 'DELETE', body: {} })).status).toBe(404)
    expect(blob.listBlobPaths).not.toHaveBeenCalled()
    expect(fake.callsTo(SQL.deleteProject)).toHaveLength(0)
  })

  it('deletes every file in the project’s folder first, then the project', async () => {
    const files = [`projects/${P1}/photo-abc.jpg`, `projects/${P1}/photo-never-saved.jpg`]
    vi.mocked(blob.listBlobPaths).mockResolvedValueOnce(files)
    expect((await send(`/api/projects?id=${P1}`, { method: 'DELETE', body: {} })).status).toBe(200)
    expect(blob.listBlobPaths).toHaveBeenCalledWith(`projects/${P1}/`)
    expect(blob.deleteBlobs).toHaveBeenCalledWith(files)
    expect(fake.callsTo(SQL.deleteProject)).toHaveLength(1)
  })

  it('when the files can’t be deleted, the project stays and she gets a plain message', async () => {
    vi.mocked(blob.deleteBlobs).mockRejectedValueOnce(new Error('store down'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await send(`/api/projects?id=${P1}`, { method: 'DELETE', body: {} })
    expect(res.status).toBe(502)
    expect((await readBody(res)).error).toMatch(/project is still here/)
    expect(fake.callsTo(SQL.deleteProject)).toHaveLength(0)
  })
})

describe('POST ?action=finish', () => {
  const FIN = {
    lockFabrics: /from fabrics where user_id = \$1 and id = any/,
    others: /p\.id <> \$3/,
    deduct: /update allocations a set qty_deducted/,
    fabricQty: /update fabrics f set qty/,
    removeOthers: /delete from allocations where id = any/,
    trimOthers: /update allocations set qty = qty_deducted/,
    deleteFabrics: /delete from fabrics where id = any/,
    touchOthers: /update projects set updated_at = now\(\) where id = any/,
    markFinished: /update projects set status = 'finished'/,
  }
  const OTHER_ALLOC = '77777777-7777-4777-8777-777777777777'
  const P2 = '88888888-8888-4888-8888-888888888888'
  const finish = (body: unknown = { today: TODAY }, id = P1) =>
    send(`/api/projects?id=${id}&action=finish`, { method: 'POST', body })

  beforeEach(() => {
    fake.on(SQL.lockProjectForEdit, [{ status: 'in_progress', date_started: '2026-09-14', date_finished: null }])
    // F1: 2 Charm Packs, all set aside for this project → used up. Also on P2's backing.
    fake.on(FIN.lockFabrics, [
      { id: F1, kind: 'precut', precut_type: 'Charm Pack', name: null, fabric_type: null, collection: 'Laguna Sunrise', maker: null, qty: '2.000' },
    ])
    fake.on(FIN.others, [{ id: OTHER_ALLOC, fabric_id: F1, project_id: P2, project_name: 'Table Runner', component: 'backing', label: null }])
    for (const pattern of [FIN.deduct, FIN.fabricQty, FIN.removeOthers, FIN.trimOthers, FIN.deleteFabrics, FIN.touchOthers, FIN.markFinished]) fake.on(pattern, [])
  })

  it('takes the fabric out, deletes what’s used up, frees other projects and reports it', async () => {
    const res = await finish()
    expect(res.status).toBe(200)
    const data = (await readBody(res)).data as { project: { id: string }; report: unknown[] }
    expect(data.project.id).toBe(P1)
    expect(data.report).toEqual([
      { tone: 'gone', text: "Used 2 packs of Charm Pack – Laguna Sunrise. All used up, so it's off your stash." },
      { tone: 'moved', text: 'Charm Pack – Laguna Sunrise was also set aside for Table Runner (backing). That item is back on Still needed.' },
    ])
    expect(fake.callsTo(SQL.lockProjectForEdit)[0].params).toEqual([P1, MOM])
    expect(fake.callsTo(SQL.lockProjectForEdit)[0].text).toMatch(/for update/)
    expect(fake.callsTo(FIN.lockFabrics)[0].params).toEqual([MOM, [F1]])
    expect(fake.callsTo(FIN.lockFabrics)[0].text).toMatch(/for update/)
    expect(fake.callsTo(FIN.others)[0].params).toEqual([[F1], MOM, P1])
    expect(fake.callsTo(FIN.deduct)[0].params).toEqual([[A1], [2], ['Charm Pack · Laguna Sunrise']])
    expect(fake.callsTo(FIN.fabricQty)).toHaveLength(0)
    expect(fake.callsTo(FIN.removeOthers)[0].params).toEqual([[OTHER_ALLOC]])
    expect(fake.callsTo(FIN.removeOthers)[0].text).toMatch(/qty_deducted is null/)
    // A row an earlier finish took part of keeps only what was used.
    expect(fake.callsTo(FIN.trimOthers)[0].params).toEqual([[OTHER_ALLOC]])
    // Other projects' rows count while some of them hasn't been taken out yet.
    expect(fake.callsTo(FIN.others)[0].text).toMatch(/a\.qty > coalesce\(a\.qty_deducted, 0\)/)
    expect(fake.callsTo(FIN.deleteFabrics)[0].params).toEqual([[F1], MOM])
    expect(fake.callsTo(FIN.touchOthers)[0].params).toEqual([[P2], MOM])
    expect(fake.callsTo(FIN.markFinished)[0].params).toEqual([P1, MOM, '2026-09-14', TODAY])
  })

  it('removes other projects’ allocations before deleting the fabric', async () => {
    await finish()
    const order = fake.calls.map((c) => c.text)
    expect(order.findIndex((t) => FIN.removeOthers.test(t))).toBeLessThan(order.findIndex((t) => FIN.deleteFabrics.test(t)))
  })

  it('fabric with some left is updated, not deleted, and other projects keep theirs', async () => {
    fake.on(FIN.lockFabrics, [
      { id: F1, kind: 'precut', precut_type: 'Charm Pack', name: null, fabric_type: null, collection: 'Laguna Sunrise', maker: null, qty: '5.000' },
    ])
    const res = await finish()
    expect((await readBody(res)).data).toMatchObject({ report: [{ tone: 'used', text: 'Used 2 packs of Charm Pack – Laguna Sunrise. 3 packs left.' }] })
    expect(fake.callsTo(FIN.fabricQty)[0].params).toEqual([[F1], [3], MOM])
    expect(fake.callsTo(FIN.others)).toHaveLength(0)
    expect(fake.callsTo(FIN.deleteFabrics)).toHaveLength(0)
    expect(fake.callsTo(FIN.removeOthers)).toHaveLength(0)
  })

  it('a never-started project is started and finished today', async () => {
    fake.on(SQL.lockProjectForEdit, [{ status: 'planned', date_started: null, date_finished: null }])
    await finish()
    expect(fake.callsTo(FIN.markFinished)[0].params).toEqual([P1, MOM, TODAY, TODAY])
  })

  it('nothing set aside: only the status changes', async () => {
    fake.on(SQL.selectProject, [projectRow({ components: [] })])
    const res = await finish()
    expect((await readBody(res)).data).toMatchObject({ report: [] })
    expect(fake.callsTo(FIN.lockFabrics)).toHaveLength(0)
    expect(fake.callsTo(FIN.deduct)).toHaveLength(0)
    expect(fake.callsTo(FIN.markFinished)).toHaveLength(1)
  })

  it('already finished → 409 and the stash is not touched (a double tap)', async () => {
    fake.on(SQL.lockProjectForEdit, [{ status: 'finished', date_started: '2026-09-14', date_finished: TODAY }])
    const res = await finish()
    expect(res.status).toBe(409)
    expect((await readBody(res)).error).toBe('This project is already finished.')
    expect(fake.callsTo(FIN.lockFabrics)).toHaveLength(0)
    expect(fake.callsTo(FIN.deduct)).toHaveLength(0)
    expect(fake.callsTo(FIN.markFinished)).toHaveLength(0)
  })

  it('another user’s project → 404', async () => {
    fake.on(SQL.lockProjectForEdit, [])
    expect((await finish()).status).toBe(404)
    expect(fake.callsTo(FIN.deduct)).toHaveLength(0)
  })

  it('needs today, as a real date', async () => {
    expect((await finish({})).status).toBe(400)
    expect((await finish({ today: '2026-02-30' })).status).toBe(400)
    expect(fake.calls).toHaveLength(0)
  })

  it('a bad id → 404; an unknown action → 404; both with no database work', async () => {
    expect((await finish({ today: TODAY }, 'p1')).status).toBe(404)
    expect((await send(`/api/projects?id=${P1}&action=explode`, { method: 'POST', body: { today: TODAY } })).status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })

  it('signed out → 401; from another site → 403', async () => {
    expect((await send(`/api/projects?id=${P1}&action=finish`, { method: 'POST', user: null, body: { today: TODAY } })).status).toBe(401)
    expect((await send(`/api/projects?id=${P1}&action=finish`, { method: 'POST', origin: 'https://evil.example', body: { today: TODAY } })).status).toBe(403)
    expect(fake.calls).toHaveLength(0)
  })
})
