import { signOut } from './authClient'
import { queryClient } from './queryClient'

/**
 * The one place the app signs out. Everything kept for this person (the cached stash and projects,
 * and the copy saved on the device from spec 21) is cleared here too, so the next person never sees it.
 *
 * `leave` moves to the sign-in page first: a page still on screen would ask for its data again the
 * moment the cache is emptied, and that request would come back "not signed in".
 */
let signingOut = false

/** True while she is signing out on purpose, so a "not signed in" answer meanwhile isn't treated as a lost session. */
export function isSigningOut(): boolean {
  return signingOut
}

export async function signOutAndForget(leave: () => void | Promise<void>): Promise<boolean> {
  signingOut = true
  try {
    const { error } = await signOut()
    if (error) return false
    await leave()
    queryClient.clear()
    return true
  } finally {
    signingOut = false
  }
}
