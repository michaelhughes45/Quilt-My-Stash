import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'

interface SetOptions {
  /** Replace the history entry instead of adding one (while she types in search). */
  replace?: boolean
}

/**
 * Filters kept in the URL query string. `read` turns the params into filters (dropping bad values);
 * `write` puts them back into a copy of the params, keeping everything else (the sort, a view).
 * Filter changes add a history entry so Back steps through them; typing in search replaces it.
 */
export function useUrlFilters<F>(read: (params: URLSearchParams) => F, write: (filters: F, base: URLSearchParams) => URLSearchParams) {
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => read(params), [read, params])

  // A function gets the filters as they are in the URL now, so a late search (after the debounce)
  // never undoes a filter she changed in the meantime.
  const setFilters = useCallback(
    (next: F | ((current: F) => F), { replace = false }: SetOptions = {}) =>
      setParams((current) => write(typeof next === 'function' ? (next as (c: F) => F)(read(current)) : next, current), { replace }),
    [setParams, read, write],
  )

  return { params, setParams, filters, setFilters }
}
