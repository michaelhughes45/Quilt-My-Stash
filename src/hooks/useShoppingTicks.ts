import { useCallback, useSyncExternalStore } from 'react'

// Shopping-list ticks are kept on this device only (prototype `S.shopDone`), so a lost signal in
// the shop never loses them. They're item ids, nothing else.

const KEY = 'qms-shopping-ticks'
const MAX_TICKS = 500
const EMPTY: readonly string[] = []

const listeners = new Set<() => void>()
let cachedRaw: string | null | undefined
let cached: readonly string[] = EMPTY

function read(): readonly string[] {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
  } catch {
    return EMPTY
  }
  if (raw === cachedRaw) return cached
  cachedRaw = raw
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : []
    cached = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, MAX_TICKS) : EMPTY
  } catch {
    cached = EMPTY
  }
  return cached
}

function write(ids: readonly string[]) {
  try {
    if (ids.length) localStorage.setItem(KEY, JSON.stringify(ids.slice(0, MAX_TICKS)))
    else localStorage.removeItem(KEY)
  } catch {
    // Storage full or blocked: the tick still shows until the page is left.
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** Untick an item, from outside the shopping page (after "Add it to my stash" saves). */
export function forgetShoppingTick(componentId: string) {
  const ticks = read()
  if (ticks.includes(componentId)) write(ticks.filter((id) => id !== componentId))
}

/** Keep only the ticks of items still on the list, so a covered item's tick is gone. */
export function keepShoppingTicks(componentIds: ReadonlySet<string>) {
  const ticks = read()
  const kept = ticks.filter((id) => componentIds.has(id))
  if (kept.length !== ticks.length) write(kept)
}

/** The ticked item ids, and ways to change them. */
export function useShoppingTicks() {
  const ticks = useSyncExternalStore(subscribe, read, () => EMPTY)
  const setTicked = useCallback((componentId: string, ticked: boolean) => {
    const current = read().filter((id) => id !== componentId)
    write(ticked ? [...current, componentId] : current)
  }, [])
  const clear = useCallback(() => write([]), [])
  return { ticks, setTicked, clear }
}
