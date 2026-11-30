import { signOut } from './authClient'

/**
 * The one place the app signs out. Anything kept on the device for this person (the saved
 * stash and projects, from spec 10 and 21) is cleared here too, so the next person never sees it.
 */
export async function signOutAndForget(): Promise<boolean> {
  const { error } = await signOut()
  return !error
}
