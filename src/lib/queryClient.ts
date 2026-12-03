import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { onlineManager, QueryClient, type Query } from '@tanstack/react-query'
import type { AsyncStorage, PersistQueryClientOptions } from '@tanstack/react-query-persist-client'

/** A 4xx answer (not signed in, not found, bad input) won't change if asked again, so it isn't retried. */
function isClientError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('status' in error)) return false
  const { status } = error
  return typeof status === 'number' && status >= 400 && status < 500
}

/** Where the offline copy of her stash and projects is saved on the device (`localStorage`). */
export const OFFLINE_COPY_KEY = 'qms-offline-copy'
/** Whose copy it is: the id of the person last signed in on this device. */
export const OFFLINE_OWNER_KEY = 'qms-offline-owner'
/** How long a saved copy is kept: 30 days. */
export const OFFLINE_MAX_AGE = 30 * 24 * 60 * 60 * 1000

/** Tags a saved copy with the app version and its owner, so another person or a new data shape never restores it. */
export function offlineBuster(version: string, ownerId: string | null): string {
  return `${version}:${ownerId ?? ''}`
}

/**
 * Only her fabrics, her projects and each project she has opened are saved for offline use, and only
 * once they have loaded. Not categories, notes or anything else. A list whose last refresh failed (weak
 * signal) still has its data and stays saved: dropping it then would lose the copy just when it's needed.
 */
export function shouldSaveQuery(queryKey: readonly unknown[], hasData: boolean): boolean {
  if (!hasData) return false
  const [root, id] = queryKey
  if (root === 'fabrics') return queryKey.length === 1
  if (root === 'projects') return queryKey.length === 1 || (queryKey.length === 2 && typeof id === 'string')
  return false
}

/** The device's storage, or null where there is none (tests, or a browser that refuses it). */
function deviceStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

let owner: string | null = deviceStorage()?.getItem(OFFLINE_OWNER_KEY) ?? null
const ownerListeners = new Set<() => void>()

/** The id of the person the saved copy (and the cache) belongs to, or null when nobody is signed in on this device. */
export function offlineOwner(): string | null {
  return owner
}

/** Calls `onChange` whenever the owner changes (for `useSyncExternalStore`). */
export function subscribeOfflineOwner(onChange: () => void): () => void {
  ownerListeners.add(onChange)
  return () => ownerListeners.delete(onChange)
}

function changeOwner(next: string | null) {
  owner = next
  if (next) deviceStorage()?.setItem(OFFLINE_OWNER_KEY, next)
  else deviceStorage()?.removeItem(OFFLINE_OWNER_KEY)
  for (const listener of ownerListeners) listener()
}

/** Writes only while someone is signed in: a save that was waiting when she signed out is dropped. */
const ownedStorage: AsyncStorage<string> = {
  getItem: (key) => deviceStorage()?.getItem(key) ?? null,
  setItem: (key, value) => {
    if (owner) deviceStorage()?.setItem(key, value)
  },
  removeItem: (key) => deviceStorage()?.removeItem(key),
}

export const persister = createAsyncStoragePersister({
  storage: ownedStorage,
  key: OFFLINE_COPY_KEY,
  // The buster is the owner at the moment of saving, not when the app opened.
  serialize: (client) => JSON.stringify({ ...client, buster: offlineBuster(__APP_VERSION__, owner) }),
})

/**
 * The one cache of server data for the whole app. Pages share it, so moving between Stash, Projects
 * and Shopping doesn't load again; it re-fetches when the app comes back to the front, so the phone
 * catches changes made on the computer.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Kept at least as long as the saved copy, or it would be dropped before it's saved. Not 30 days:
      // timers longer than about 24.8 days overflow and fire at once, so unused data is simply kept.
      gcTime: Infinity,
      refetchOnWindowFocus: true,
      retry: (failureCount, error) => failureCount < 1 && !isClientError(error),
    },
    // A change is sent now or fails with a plain message: never held back to send later.
    mutations: { networkMode: 'always' },
  },
})

/** For `PersistQueryClientProvider`: restore the copy saved for the person last signed in here. */
export const persistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
  persister,
  maxAge: OFFLINE_MAX_AGE,
  buster: offlineBuster(__APP_VERSION__, owner),
  dehydrateOptions: {
    shouldDehydrateQuery: (query: Query) => shouldSaveQuery(query.queryKey, query.state.data !== undefined),
  },
}

/**
 * Forget everything kept for this person: the cache, the saved copy and whose it was. Used on sign
 * out and when the session is gone, so the next person on the device never sees it.
 */
export function forgetOfflineCopy(): void {
  // First, so a save already waiting is dropped (see ownedStorage).
  changeOwner(null)
  queryClient.clear()
  void persister.removeClient()
}

/** The session says who is signed in. Someone else's copy is forgotten first; from now on, saves are theirs. */
export function setOfflineOwner(userId: string): void {
  if (owner === userId) return
  if (owner !== null) forgetOfflineCopy()
  changeOwner(userId)
}

// TanStack Query assumes it's online until the browser says otherwise: start from what the browser knows,
// so an app opened with no signal waits (and shows the saved copy) instead of failing every request.
if (typeof navigator !== 'undefined') onlineManager.setOnline(navigator.onLine)
