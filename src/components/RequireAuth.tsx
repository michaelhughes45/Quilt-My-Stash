import { useEffect, useSyncExternalStore } from 'react'
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { useSession } from '../lib/authClient'
import { forgetOfflineCopy, offlineOwner, setOfflineOwner, subscribeOfflineOwner } from '../lib/queryClient'
import { safeNext, signInPathFor } from '../lib/safeNext'

/** Calm stand-in while the session is checked, so the page doesn't flash the sign-in form. */
function SessionLoading({ message }: { message: string }) {
  return (
    <p className="muted card session-loading" role="status">
      {message}
    </p>
  )
}

/** The session check never got an answer (no signal), as opposed to an answer that says "signed out". */
function isNoAnswer(error: unknown): boolean {
  if (!error) return false
  const status = statusOf(error)
  return status === undefined || status === 0
}

function statusOf(error: unknown): number | undefined {
  const status = typeof error === 'object' && error !== null && 'status' in error ? error.status : undefined
  return typeof status === 'number' ? status : undefined
}

/**
 * Wraps every signed-in page. Signed out → `/signin?next=<this page>`. Only a redirect for a
 * friendlier experience: every `/api` function checks the session itself.
 *
 * With no signal the session can't be checked: someone who has signed in on this device before gets
 * the copy saved for offline use (read-only, and the pages say so); anyone else a "connect once" note.
 */
export function RequireAuth() {
  const { data, isPending, error } = useSession()
  const location = useLocation()
  const userId = data?.user.id
  // An answer that says nobody is signed in (no session, or a 401). Not a check that never got through,
  // and not a server hiccup: those keep her saved copy.
  const signedOut = !isPending && !data && (!error || statusOf(error) === 401)
  // Whose data the cache (and the saved copy) holds.
  const owner = useSyncExternalStore(subscribeOfflineOwner, offlineOwner)

  useEffect(() => {
    if (userId) setOfflineOwner(userId)
    // The session is gone (expired, or signed out on another device): nothing of hers stays on the device.
    else if (signedOut) forgetOfflineCopy()
  }, [userId, signedOut])

  // Above the app shell, so it brings its own page margins. Also while someone else's copy is being
  // forgotten, so it never shows for a moment.
  if (isPending || (userId && owner !== userId))
    return (
      <div className="wrap session-loading-page">
        <SessionLoading message="Opening your stash…" />
      </div>
    )
  if (data) return <Outlet />
  if (isNoAnswer(error)) {
    if (owner) return <Outlet />
    return (
      <div className="wrap session-loading-page">
        <p className="card session-loading" role="status">
          <b>You're offline.</b> Connect once to see your stash here.
        </p>
      </div>
    )
  }
  return <Navigate to={signInPathFor(location.pathname + location.search + location.hash)} replace />
}

/**
 * Wraps `/`, `/signin` and `/signup`: someone signed in goes to `?next=` (if it's a page on this
 * site) or their stash. This is also what moves her on right after signing in.
 */
export function RedirectIfSignedIn() {
  const { data, isPending } = useSession()
  const [params] = useSearchParams()
  if (isPending) return <SessionLoading message="One moment…" />
  if (data) return <Navigate to={safeNext(params.get('next'))} replace />
  return <Outlet />
}
