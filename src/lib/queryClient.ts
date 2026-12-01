import { QueryClient } from '@tanstack/react-query'

/** A 4xx answer (not signed in, not found, bad input) won't change if asked again, so it isn't retried. */
function isClientError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('status' in error)) return false
  const { status } = error
  return typeof status === 'number' && status >= 400 && status < 500
}

/**
 * The one cache of server data for the whole app. Pages share it, so moving between Stash, Projects
 * and Shopping doesn't load again; it re-fetches when the app comes back to the front, so the phone
 * catches changes made on the computer.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      retry: (failureCount, error) => failureCount < 1 && !isClientError(error),
    },
  },
})
