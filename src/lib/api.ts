import type { ApiResult, FieldErrors } from '../types/api'
import { forgetOfflineCopy } from './queryClient'
import { signInPathFor } from './safeNext'
import { isSigningOut } from './signOut'

export const OFFLINE_MESSAGE = "Couldn't reach Quilt My Stash. Check your signal and try again."
const UNEXPECTED_MESSAGE = 'Something went wrong. Please try again.'
/**
 * How long a read waits on a weak signal before giving up, so the page can say so instead of waiting
 * minutes. Writes have no limit: a slow save may still arrive, and giving up on it would be a lie.
 */
export const READ_TIMEOUT_MS = 15_000

/** A failed API call, with the plain message from the server (or ours) and any field errors. */
export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors?: FieldErrors

  /** `status` is 0 when the request never got an answer (no signal). */
  constructor(status: number, message: string, fieldErrors?: FieldErrors) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

/** Turn a response into its `data`, or throw an `ApiError` with the server's `{ error, fieldErrors }`. */
export async function readResponse<T>(res: Response): Promise<T> {
  let body: unknown
  try {
    body = await res.json()
  } catch {
    body = undefined
  }
  const result = body as Partial<ApiResult<T>> | undefined
  if (res.ok && result && 'data' in result) return result.data as T
  const error = result && 'error' in result && typeof result.error === 'string' ? result.error : UNEXPECTED_MESSAGE
  const fieldErrors = result && 'fieldErrors' in result ? result.fieldErrors : undefined
  throw new ApiError(res.ok ? 500 : res.status, error, fieldErrors)
}

/**
 * The session is gone (signed out on another device, or expired): forget this person's data so the
 * next person never sees it, and go to sign in. A full page load also resets the saved session.
 */
function signedOut() {
  // Signing out on purpose already clears the cache and moves to sign in, once the page has gone.
  if (isSigningOut()) return
  forgetOfflineCopy()
  if (typeof window === 'undefined') return
  const { pathname, search, hash } = window.location
  // Already on the way in: don't reload the form she may be typing in.
  if (pathname === '/signin' || pathname === '/signup') return
  window.location.assign(signInPathFor(pathname + search + hash))
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const init: RequestInit = { method, credentials: 'same-origin', headers: { Accept: 'application/json' } }
  // Every write says JSON, even a DELETE with no body: the API refuses writes without it (cross-site check).
  if (method !== 'GET') init.headers = { ...init.headers, 'Content-Type': 'application/json' }
  if (body !== undefined) init.body = JSON.stringify(body)
  if (method === 'GET') init.signal = AbortSignal.timeout(READ_TIMEOUT_MS)
  let res: Response
  try {
    res = await fetch(path, init)
  } catch {
    throw new ApiError(0, OFFLINE_MESSAGE)
  }
  if (res.status === 401) signedOut()
  return readResponse<T>(res)
}

/** True when a request never got an answer (no signal, or too weak to get through). */
export function isNoSignal(error: unknown): boolean {
  return error instanceof ApiError && error.status === 0
}

/** The only way the front end calls `/api`. Sends the session cookie; returns `data` or throws `ApiError`. */
export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
}
