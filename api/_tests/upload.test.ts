import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest, fake, MOM, readBody } from './helpers.js'

vi.mock('../_lib/env.js', async () => (await import('./helpers.js')).mockEnvModule())
vi.mock('../_lib/auth.js', async () => (await import('./helpers.js')).mockAuthModule())
vi.mock('../_lib/db.js', async (importOriginal) => (await import('./helpers.js')).mockDbModule(importOriginal))
vi.mock('../_lib/blob.js', () => ({ blobToken: () => 'vercel_blob_rw_store_secret' }))
// handleUpload as the real one runs it: ask onBeforeGenerateToken, then sign a token with its answer.
vi.mock('@vercel/blob/client', () => ({
  handleUpload: vi.fn(async ({ body, onBeforeGenerateToken }) => {
    const { pathname, clientPayload, multipart } = body.payload
    const options = await onBeforeGenerateToken(pathname, clientPayload, multipart)
    return { type: body.type, clientToken: `token:${JSON.stringify({ pathname, ...options })}` }
  }),
}))

const { default: handler } = await import('../upload.js')

const P1 = '11111111-1111-4111-8111-111111111111'
const SQL = {
  project: /^select id from projects where id = \$1 and user_id = \$2$/,
  room: /count\(\*\) filter \(where i\.project_id = \$1\)/,
}

const ask = (payload: Record<string, unknown> = {}, options: Parameters<typeof apiRequest>[1] = {}) =>
  handler.fetch(
    apiRequest('/api/upload', {
      method: 'POST',
      body: {
        type: 'blob.generate-client-token',
        payload: { pathname: `projects/${P1}/photo.jpg`, clientPayload: JSON.stringify({ projectId: P1 }), multipart: false, ...payload },
      },
      ...options,
    }),
  )

const tokenOptions = async (res: Response) => {
  const { clientToken } = (await res.json()) as { clientToken: string }
  return JSON.parse(clientToken.slice('token:'.length)) as Record<string, unknown>
}

beforeEach(() => {
  fake.reset()
  fake.on(SQL.project, [{ id: P1 }])
  fake.on(SQL.room, [{ on_project: 4, on_account: 20 }])
})

describe('POST /api/upload', () => {
  it('signed out → 401, cross-site → 403, wrong method → 405', async () => {
    expect((await ask({}, { user: null })).status).toBe(401)
    expect((await ask({}, { origin: 'https://evil.example' })).status).toBe(403)
    expect((await handler.fetch(apiRequest('/api/upload'))).status).toBe(405)
    expect(fake.calls).toHaveLength(0)
  })

  it('gives a short-lived token for one JPEG of at most 2 MB, with a random name, in her project’s folder', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-02T12:00:00Z'))
    const res = await ask()
    vi.useRealTimers()
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await tokenOptions(res)).toEqual({
      pathname: `projects/${P1}/photo.jpg`,
      allowedContentTypes: ['image/jpeg'],
      maximumSizeInBytes: 2 * 1024 * 1024,
      addRandomSuffix: true,
      allowOverwrite: false,
      validUntil: new Date('2026-12-02T12:05:00Z').getTime(),
    })
    expect(fake.callsTo(SQL.project)[0].params).toEqual([P1, MOM])
  })

  it('another user’s project → 404, no token', async () => {
    fake.on(SQL.project, [])
    expect((await ask()).status).toBe(404)
  })

  it.each([
    ['no project', { clientPayload: null }],
    ['a project id that isn’t a UUID', { clientPayload: JSON.stringify({ projectId: 'p1' }) }],
    ['a payload that isn’t JSON', { clientPayload: 'not json' }],
  ])('%s → 404', async (_, payload) => {
    expect((await ask(payload)).status).toBe(404)
    expect(fake.calls).toHaveLength(0)
  })

  it.each([
    ['another project’s folder', { pathname: 'projects/99999999-9999-4999-8999-999999999999/photo.jpg' }],
    ['a different file name', { pathname: `projects/${P1}/page.html` }],
    ['a multipart upload', { multipart: true }],
  ])('%s → 400', async (_, payload) => {
    expect((await ask(payload)).status).toBe(400)
  })

  it('the upload-finished callback is refused (the browser saves the photo itself)', async () => {
    const res = await handler.fetch(
      apiRequest('/api/upload', { method: 'POST', body: { type: 'blob.upload-completed', payload: {} } }),
    )
    expect(res.status).toBe(400)
  })

  it('a token request with no payload → 400, not a crash', async () => {
    const res = await handler.fetch(apiRequest('/api/upload', { method: 'POST', body: { type: 'blob.generate-client-token' } }))
    expect(res.status).toBe(400)
  })

  it('no room for another photo → the plain limit message, no token', async () => {
    fake.on(SQL.room, [{ on_project: 30, on_account: 30 }])
    const res = await ask()
    expect(res.status).toBe(400)
    expect((await readBody(res)).error).toMatch(/limit of 30 photos on a project/)
  })
})
