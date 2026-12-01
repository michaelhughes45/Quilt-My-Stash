import { z } from 'zod'
import type { ApiResult, FieldErrors } from '../../src/types/api.js'
import { getEnv } from './env.js'

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
export type Handler = (req: Request) => Response | Promise<Response>

const WRITE_METHODS: ReadonlySet<string> = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

const FRIENDLY_500 = 'Something went wrong on our end. Please try again in a minute.'

/** Thrown inside a handler to send a plain error reply; caught by `methods()`. */
export class HttpError extends Error {
  readonly status: number
  readonly fieldErrors?: FieldErrors

  constructor(status: number, message: string, fieldErrors?: FieldErrors) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

/** A JSON reply in the `ApiResult` shape. */
export function json<T>(status: number, body: ApiResult<T>): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}

/** Validates `input` with `schema`, or throws a 400 with field errors. */
export function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  const { formErrors, fieldErrors } = z.flattenError(result.error)
  const errors: FieldErrors = {}
  for (const [key, messages] of Object.entries(fieldErrors)) {
    if (Array.isArray(messages) && messages.length > 0) errors[key] = messages
  }
  if (formErrors.length > 0) errors._form = formErrors
  throw new HttpError(400, 'Please check the highlighted fields.', errors)
}

/** Every `?id=` and body id. */
export const idParam = z.uuid()

/** The `?id=` query parameter as a UUID. Missing or malformed → 404, never a Postgres error. */
export function requireId(req: Request, name = 'id'): string {
  const value = new URL(req.url).searchParams.get(name)
  const result = idParam.safeParse(value)
  if (!result.success) throw new HttpError(404, 'Not found.')
  return result.data
}

/** An id in a JSON body (`{ projectId }`) as a UUID. Missing or malformed → 404, like `requireId`. */
export function requireBodyId(body: unknown, key: string): string {
  const value = typeof body === 'object' && body !== null ? (body as Record<string, unknown>)[key] : undefined
  const result = idParam.safeParse(value)
  if (!result.success) throw new HttpError(404, 'Not found.')
  return result.data
}

/** Reads a JSON body; anything that isn't valid JSON is a 400. */
export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json()
  } catch {
    throw new HttpError(400, 'The request body must be JSON.')
  }
}

function originOf(url: string | undefined): string | null {
  if (!url) return null
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

/**
 * Cross-site request protection for our own functions: a write must come from the app's own
 * origin (`BETTER_AUTH_URL`) and be JSON (a plain HTML form can't send `application/json`).
 */
export function isAllowedWrite(req: Request, appUrl: string | undefined): boolean {
  const expected = originOf(appUrl)
  const origin = req.headers.get('origin')
  const contentType = req.headers.get('content-type') ?? ''
  const mediaType = contentType.split(';')[0]?.trim().toLowerCase()
  return expected !== null && origin === expected && mediaType === 'application/json'
}

/**
 * Builds a function's default export: switches on the HTTP method (405 otherwise), refuses
 * cross-site writes (403), and turns thrown errors into JSON (an `HttpError` as itself, anything
 * else logged and sent as a friendly 500).
 */
export function methods(
  handlers: Partial<Record<Method, Handler>>,
  options: { appUrl?: () => string | undefined } = {},
): { fetch: (req: Request) => Promise<Response> } {
  const appUrl = options.appUrl ?? (() => getEnv().BETTER_AUTH_URL)
  const allowed = Object.keys(handlers).join(', ')

  return {
    async fetch(req) {
      try {
        const handler = handlers[req.method as Method]
        if (!handler) {
          return new Response(JSON.stringify({ error: 'That method is not allowed here.' }), {
            status: 405,
            headers: { 'Content-Type': 'application/json', Allow: allowed },
          })
        }
        if (WRITE_METHODS.has(req.method) && !isAllowedWrite(req, appUrl())) {
          return json(403, { error: 'That request was refused.' })
        }
        return await handler(req)
      } catch (err) {
        if (err instanceof HttpError) {
          return json(err.status, { error: err.message, fieldErrors: err.fieldErrors })
        }
        console.error(`${req.method} ${new URL(req.url).pathname} failed`, err)
        return json(500, { error: FRIENDLY_500 })
      }
    },
  }
}
