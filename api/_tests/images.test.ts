import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest, fake, MOM, readBody } from './helpers.js'
import { happyDb, P1, SQL } from './projectFixtures.js'

vi.mock('../_lib/env.js', async () => (await import('./helpers.js')).mockEnvModule())
vi.mock('../_lib/auth.js', async () => (await import('./helpers.js')).mockAuthModule())
vi.mock('../_lib/db.js', async (importOriginal) => (await import('./helpers.js')).mockDbModule(importOriginal))
vi.mock('../_lib/blob.js', () => ({ blobInfo: vi.fn(), readBlob: vi.fn(), deleteBlobs: vi.fn() }))

const { default: handler } = await import('../images.js')
const blob = await import('../_lib/blob.js')

const I1 = '77777777-7777-4777-8777-777777777777'
const PATH = `projects/${P1}/photo-Xy12AbC.jpg`
const STORE_URL = `https://store.private.blob.vercel-storage.com/${PATH}`

const IMG = {
  room: /count\(\*\) filter \(where i\.project_id = \$1\)/,
  insert: /insert into project_images/,
  setMainOnSave: /set main_image_id = case/,
  find: /select i\.pathname, i\.project_id/,
  caption: /update project_images i set caption/,
  setMain: /update projects p set main_image_id = i\.id/,
  delete: /delete from project_images i/,
  lockProject: /^select id from projects where id = \$1 and user_id = \$2 for update$/,
}

const send = (path: string, options?: Parameters<typeof apiRequest>[1]) => handler.fetch(apiRequest(path, options))
const save = (body: Record<string, unknown> = {}) =>
  send('/api/images', { method: 'POST', body: { projectId: P1, pathname: PATH, ...body } })

beforeEach(() => {
  vi.clearAllMocks()
  happyDb()
  fake.on(IMG.lockProject, [{ id: P1 }])
  fake.on(IMG.room, [{ on_project: 3, on_account: 10 }])
  fake.on(IMG.insert, [{ id: I1 }])
  fake.on(IMG.setMainOnSave, [])
  fake.on(IMG.find, [{ pathname: PATH, project_id: P1 }])
  fake.on(IMG.caption, [{ project_id: P1 }])
  fake.on(IMG.setMain, [{ id: P1 }])
  fake.on(IMG.delete, [{ project_id: P1 }])
  vi.mocked(blob.blobInfo).mockResolvedValue({
    url: STORE_URL,
    pathname: PATH,
    contentType: 'image/jpeg',
    size: 310_000,
  } as Awaited<ReturnType<typeof blob.blobInfo>>)
  vi.mocked(blob.deleteBlobs).mockResolvedValue()
})

describe('signed out, cross-site and bad ids', () => {
  it.each([
    ['GET', `/api/images?id=${I1}`],
    ['POST', '/api/images'],
    ['PUT', `/api/images?id=${I1}`],
    ['DELETE', `/api/images?id=${I1}`],
  ])('%s without a session → 401, no database or store work', async (method, path) => {
    const body = method === 'GET' ? undefined : { projectId: P1, pathname: PATH }
    expect((await send(path, { method, user: null, body })).status).toBe(401)
    expect(fake.calls).toHaveLength(0)
    expect(blob.readBlob).not.toHaveBeenCalled()
    expect(blob.deleteBlobs).not.toHaveBeenCalled()
  })

  it('a write from another origin → 403', async () => {
    const res = await send(`/api/images?id=${I1}`, { method: 'DELETE', origin: 'https://evil.example', body: {} })
    expect(res.status).toBe(403)
    expect(blob.deleteBlobs).not.toHaveBeenCalled()
  })

  it.each(['GET', 'PUT', 'DELETE'])('%s with a non-UUID id → 404 before any database work', async (method) => {
    const res = await send('/api/images?id=nope', { method, body: method === 'GET' ? undefined : { caption: 'x' } })
    expect(res.status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })

  it('POST with a bad project id → 404', async () => {
    expect((await save({ projectId: 'p1' })).status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })
})

describe('GET ?id= (the photo itself)', () => {
  it('streams her photo as a JPEG that is never sniffed, cached only by her browser', async () => {
    vi.mocked(blob.readBlob).mockResolvedValue({
      statusCode: 200,
      stream: new Blob(['jpeg bytes']).stream(),
      headers: new Headers(),
      blob: { etag: '"e1"', contentType: 'text/html', size: 10 },
    } as unknown as Awaited<ReturnType<typeof blob.readBlob>>)
    const res = await send(`/api/images?id=${I1}`)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('image/jpeg')
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    expect(res.headers.get('cache-control')).toMatch(/^private/)
    expect(await res.text()).toBe('jpeg bytes')
    expect(fake.callsTo(IMG.find)[0].params).toEqual([I1, MOM])
    expect(blob.readBlob).toHaveBeenCalledWith(PATH, undefined)
  })

  it('passes the browser’s ETag on and answers 304 when it has the photo already', async () => {
    vi.mocked(blob.readBlob).mockResolvedValue({
      statusCode: 304,
      stream: null,
      headers: new Headers(),
      blob: { etag: '"e1"' },
    } as unknown as Awaited<ReturnType<typeof blob.readBlob>>)
    const req = apiRequest(`/api/images?id=${I1}`)
    req.headers.set('if-none-match', '"e1"')
    const res = await handler.fetch(req)
    expect(res.status).toBe(304)
    expect(blob.readBlob).toHaveBeenCalledWith(PATH, '"e1"')
  })

  it('another user’s photo → 404 and the store is never asked', async () => {
    fake.on(IMG.find, [])
    expect((await send(`/api/images?id=${I1}`)).status).toBe(404)
    expect(blob.readBlob).not.toHaveBeenCalled()
  })

  it('a row whose file is gone → 404', async () => {
    vi.mocked(blob.readBlob).mockResolvedValue(null)
    expect((await send(`/api/images?id=${I1}`)).status).toBe(404)
  })
})

describe('POST (save an uploaded photo)', () => {
  it('saves it with the store’s own URL and returns the project', async () => {
    const res = await save({ url: 'https://evil.example/x.jpg', isCompletedPhoto: true })
    expect(res.status).toBe(201)
    expect((await readBody(res)).data).toMatchObject({ id: P1, images: [] })
    expect(fake.callsTo(IMG.insert)[0].params).toEqual([P1, STORE_URL, PATH, true])
    expect(fake.callsTo(IMG.lockProject)[0].params).toEqual([P1, MOM])
  })

  it('makes it the main photo when asked, or when there is none yet', async () => {
    await save({ makeMain: true })
    expect(fake.callsTo(IMG.setMainOnSave)[0].params).toEqual([P1, I1, true])
    expect(fake.callsTo(IMG.setMainOnSave)[0].text).toMatch(/or main_image_id is null/)
  })

  it.each([
    ['another project’s folder', `projects/99999999-9999-4999-8999-999999999999/photo-abc.jpg`],
    ['outside the projects folder', 'avatars/photo.jpg'],
    ['a path that climbs out', `projects/${P1}/../x/photo.jpg`],
    ['not a JPEG name', `projects/${P1}/photo-abc.png`],
  ])('refuses a file in %s', async (_, pathname) => {
    expect((await save({ pathname })).status).toBe(400)
    expect(blob.blobInfo).not.toHaveBeenCalled()
    expect(fake.calls).toHaveLength(0)
  })

  it('refuses a file that isn’t in the store, isn’t a JPEG or is too big', async () => {
    vi.mocked(blob.blobInfo).mockResolvedValueOnce(null)
    expect((await save()).status).toBe(400)
    vi.mocked(blob.blobInfo).mockResolvedValueOnce({ url: STORE_URL, pathname: PATH, contentType: 'image/png', size: 10 } as never)
    expect((await save()).status).toBe(400)
    vi.mocked(blob.blobInfo).mockResolvedValueOnce({ url: STORE_URL, pathname: PATH, contentType: 'image/jpeg', size: 3_000_000 } as never)
    expect((await save()).status).toBe(400)
    expect(fake.callsTo(IMG.insert)).toHaveLength(0)
  })

  it('another user’s project → 404, and the store is never asked about the file', async () => {
    fake.on(SQL.ownProject, [])
    expect((await save()).status).toBe(404)
    expect(blob.blobInfo).not.toHaveBeenCalled()
    expect(fake.callsTo(IMG.insert)).toHaveLength(0)
  })

  it('a project deleted between the check and the save → 404', async () => {
    fake.on(IMG.lockProject, [])
    expect((await save()).status).toBe(404)
    expect(fake.callsTo(IMG.insert)).toHaveLength(0)
  })

  it('the 31st photo on a project → a plain 400', async () => {
    fake.on(IMG.room, [{ on_project: 30, on_account: 30 }])
    const res = await save()
    expect(res.status).toBe(400)
    expect((await readBody(res)).error).toBe("You've reached the limit of 30 photos on a project. Delete one to add another.")
  })

  it('the 501st photo on her account → a plain 400', async () => {
    fake.on(IMG.room, [{ on_project: 2, on_account: 500 }])
    expect((await readBody(await save())).error).toMatch(/limit of 500 photos\./)
  })

  it('the same upload saved twice → 409', async () => {
    fake.on(IMG.insert, () => {
      throw Object.assign(new Error('duplicate'), { code: '23505' })
    })
    expect((await save()).status).toBe(409)
  })
})

describe('PUT', () => {
  it('changes the caption (trimmed, blank → none), scoped through the project', async () => {
    const res = await send(`/api/images?id=${I1}`, { method: 'PUT', body: { caption: '  Blocks on the bed  ' } })
    expect(res.status).toBe(200)
    expect(fake.callsTo(IMG.caption)[0].params).toEqual([I1, MOM, 'Blocks on the bed'])
    await send(`/api/images?id=${I1}`, { method: 'PUT', body: { caption: '   ' } })
    expect(fake.callsTo(IMG.caption)[1].params).toEqual([I1, MOM, null])
  })

  it('a caption over 200 characters → 400', async () => {
    expect((await send(`/api/images?id=${I1}`, { method: 'PUT', body: { caption: 'x'.repeat(201) } })).status).toBe(400)
  })

  it('?action=main makes it the main photo', async () => {
    const res = await send(`/api/images?id=${I1}&action=main`, { method: 'PUT', body: {} })
    expect(res.status).toBe(200)
    expect(fake.callsTo(IMG.setMain)[0].params).toEqual([I1, MOM])
  })

  it('an unknown action → 404', async () => {
    expect((await send(`/api/images?id=${I1}&action=rotate`, { method: 'PUT', body: {} })).status).toBe(404)
  })

  it('another user’s photo → 404', async () => {
    fake.on(IMG.caption, [])
    fake.on(IMG.setMain, [])
    expect((await send(`/api/images?id=${I1}`, { method: 'PUT', body: { caption: 'x' } })).status).toBe(404)
    expect((await send(`/api/images?id=${I1}&action=main`, { method: 'PUT', body: {} })).status).toBe(404)
  })
})

describe('DELETE', () => {
  it('deletes the file first, then the row, and returns the project', async () => {
    const res = await send(`/api/images?id=${I1}`, { method: 'DELETE', body: {} })
    expect(res.status).toBe(200)
    expect(blob.deleteBlobs).toHaveBeenCalledWith([PATH])
    expect(fake.callsTo(IMG.delete)[0].params).toEqual([I1, MOM])
    expect(fake.callsTo(SQL.selectProject)).not.toHaveLength(0)
  })

  it('another user’s photo → 404 and no file is deleted', async () => {
    fake.on(IMG.find, [])
    expect((await send(`/api/images?id=${I1}`, { method: 'DELETE', body: {} })).status).toBe(404)
    expect(blob.deleteBlobs).not.toHaveBeenCalled()
  })

  it('when the file can’t be deleted, the photo stays and she gets a plain message', async () => {
    vi.mocked(blob.deleteBlobs).mockRejectedValueOnce(new Error('store down'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await send(`/api/images?id=${I1}`, { method: 'DELETE', body: {} })
    expect(res.status).toBe(502)
    expect((await readBody(res)).error).toMatch(/couldn’t delete that photo/)
    expect(fake.callsTo(IMG.delete)).toHaveLength(0)
  })
})
