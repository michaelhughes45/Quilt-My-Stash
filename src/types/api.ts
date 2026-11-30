/** Field name → messages, as returned with a 400 for invalid input. */
export type FieldErrors = Record<string, string[]>

/** Every `/api` response body: `{ data }` on success, `{ error, fieldErrors? }` on failure. */
export type ApiResult<T> = { data: T } | { error: string; fieldErrors?: FieldErrors }
