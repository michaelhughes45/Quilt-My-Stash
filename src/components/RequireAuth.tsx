import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { useSession } from '../lib/authClient'
import { safeNext, signInPathFor } from '../lib/safeNext'

/** Calm stand-in while the session is checked, so the page doesn't flash the sign-in form. */
function SessionLoading({ message }: { message: string }) {
  return (
    <p className="muted card session-loading" role="status">
      {message}
    </p>
  )
}

/**
 * Wraps every signed-in page. Signed out → `/signin?next=<this page>`. Only a redirect for a
 * friendlier experience: every `/api` function checks the session itself.
 */
export function RequireAuth() {
  const { data, isPending } = useSession()
  const location = useLocation()
  // Above the app shell, so it brings its own page margins.
  if (isPending)
    return (
      <div className="wrap session-loading-page">
        <SessionLoading message="Opening your stash…" />
      </div>
    )
  if (!data) return <Navigate to={signInPathFor(location.pathname + location.search + location.hash)} replace />
  return <Outlet />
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
