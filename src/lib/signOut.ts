import { authClient, signOut } from './authClient'
import { forgetOfflineCopy } from './queryClient'

/**
 * The one place the app signs out. Everything kept for this person (the cached stash and projects,
 * and the copy saved on the device for offline use) is cleared here too, so the next person never sees it.
 *
 * `leave` moves to the sign-in page first: a page still on screen would ask for its data again the
 * moment the cache is emptied, and that request would come back "not signed in".
 */
let signingOut = false

/** True while she is signing out on purpose, so a "not signed in" answer meanwhile isn't treated as a lost session. */
export function isSigningOut(): boolean {
  return signingOut
}

/**
 * After signing out, Better Auth still remembers the old session until its own check of the server
 * comes back, and until then the sign-in page would send her straight back to her stash. So wait for
 * that (at most 8 seconds; "Signing out…" shows meanwhile).
 */
function sessionForgotten(): Promise<void> {
  const session = authClient.$store.atoms.session
  return new Promise((resolve) => {
    let stop = () => {}
    const done = () => {
      clearTimeout(timer)
      stop()
      resolve()
    }
    const timer = setTimeout(done, 8000)
    stop = session.subscribe((value: { data: unknown }) => {
      // Later, so `stop` is set even when the session is already gone.
      if (!value.data) queueMicrotask(done)
    })
  })
}

export async function signOutAndForget(leave: () => void | Promise<void>): Promise<boolean> {
  signingOut = true
  try {
    const { error } = await signOut()
    if (error) return false
    await sessionForgotten()
    await leave()
    forgetOfflineCopy()
    return true
  } finally {
    signingOut = false
  }
}
