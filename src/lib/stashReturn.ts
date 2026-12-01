// The fabric form goes back to the stash with the sort and filters she had. The stash's query string
// travels in router state (`stashReturnState`), and `stashPath` reads it back defensively.

export interface StashReturnState {
  stashSearch: string
}

const MAX_SEARCH_LENGTH = 1000

/** Router state for a link from the stash to a fabric: `<Link state={stashReturnState(search)}>`. */
export function stashReturnState(search: string): StashReturnState {
  return { stashSearch: search }
}

/** `/stash` plus the query string she left it with, or plain `/stash`. Only ever a `?…` on /stash. */
export function stashPath(state: unknown): string {
  const search =
    typeof state === 'object' && state !== null && 'stashSearch' in state ? (state as StashReturnState).stashSearch : ''
  if (typeof search !== 'string' || !search.startsWith('?') || search.length > MAX_SEARCH_LENGTH) return '/stash'
  if (search.includes('#')) return '/stash'
  return search === '?' ? '/stash' : `/stash${search}`
}
