import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, OFFLINE_MESSAGE, READ_TIMEOUT_MS, api, isNoSignal, readResponse } from './api'
import { queryClient } from './queryClient'

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

async function caught(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise
  } catch (error) {
    if (error instanceof ApiError) return error
    throw error
  }
  throw new Error('expected an ApiError')
}

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
})

describe('readResponse', () => {
  it('returns data on success', async () => {
    await expect(readResponse(jsonResponse(200, { data: [1, 2] }))).resolves.toEqual([1, 2])
  })

  it('throws the server message, status and field errors', async () => {
    const error = await caught(readResponse(jsonResponse(400, { error: 'Check the form', fieldErrors: { qty: ['Too big'] } })))
    expect(error.status).toBe(400)
    expect(error.message).toBe('Check the form')
    expect(error.fieldErrors).toEqual({ qty: ['Too big'] })
  })

  it('a body that is not JSON gets a plain message', async () => {
    const error = await caught(readResponse(new Response('<html>oops</html>', { status: 502 })))
    expect(error.status).toBe(502)
    expect(error.message).toBe('Something went wrong. Please try again.')
  })

  it('a 200 without data is treated as a failure', async () => {
    const error = await caught(readResponse(jsonResponse(200, { nope: true })))
    expect(error.status).toBe(500)
  })
})

describe('api', () => {
  it('GET sends the cookie and no body', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { data: 'ok' }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(api.get('/api/fabrics')).resolves.toBe('ok')
    expect(fetchMock).toHaveBeenCalledWith('/api/fabrics', expect.objectContaining({ method: 'GET', credentials: 'same-origin' }))
    const init = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(init[1].body).toBeUndefined()
  })

  it('writes send JSON with its content type', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(201, { data: { id: 'x' } }))
    vi.stubGlobal('fetch', fetchMock)
    await api.post('/api/fabrics', { qty: 1 })
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(init.method).toBe('POST')
    expect(init.body).toBe('{"qty":1}')
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json' })
  })

  it('DELETE has no body but still says JSON, which the server requires of every write', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { data: { id: 'x' } }))
    vi.stubGlobal('fetch', fetchMock)
    await api.delete('/api/fabrics?id=x')
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(init.method).toBe('DELETE')
    expect(init.body).toBeUndefined()
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json' })
  })

  it('no signal becomes a plain ApiError with status 0', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))))
    const error = await caught(api.get('/api/fabrics'))
    expect(error.status).toBe(0)
    expect(error.message).toBe(OFFLINE_MESSAGE)
  })

  it('a read on a weak signal gives up after the time limit, as no signal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_path: string, init: RequestInit) =>
          new Promise((_resolve, reject) => init.signal?.addEventListener('abort', () => reject(init.signal?.reason))),
      ),
    )
    const timer = new AbortController()
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timer.signal)
    const pending = caught(api.get('/api/fabrics'))
    expect(timeout).toHaveBeenCalledWith(READ_TIMEOUT_MS)
    timer.abort(new DOMException('timed out', 'TimeoutError'))
    const error = await pending
    expect(error.status).toBe(0)
    expect(isNoSignal(error)).toBe(true)
  })

  it('a write has no time limit (a slow save may still arrive)', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { data: {} }))
    vi.stubGlobal('fetch', fetchMock)
    await api.post('/api/fabrics', {})
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(init.signal).toBeUndefined()
  })

  it('a 401 forgets every cached query', async () => {
    queryClient.setQueryData(['fabrics'], [{ id: 'someone else' }])
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(401, { error: 'Please sign in.' })))
    const error = await caught(api.get('/api/fabrics'))
    expect(error.status).toBe(401)
    expect(queryClient.getQueryData(['fabrics'])).toBeUndefined()
  })
})

describe('isNoSignal', () => {
  it('is true only for a request that never got an answer', () => {
    expect(isNoSignal(new ApiError(0, OFFLINE_MESSAGE))).toBe(true)
    expect(isNoSignal(new ApiError(500, 'Something went wrong.'))).toBe(false)
    expect(isNoSignal(new Error('x'))).toBe(false)
    expect(isNoSignal(null)).toBe(false)
  })
})
