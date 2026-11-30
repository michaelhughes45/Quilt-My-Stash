import { useState } from 'react'
import { signIn } from '../../lib/authClient'
import { googleErrorMessage } from '../../lib/authErrors'
import { safeNext } from '../../lib/safeNext'
import styles from './Auth.module.css'

interface GoogleButtonProps {
  /** The `?next=` page to land on afterwards. */
  next: string | null
}

/**
 * "Continue with Google". Better Auth sends the browser to Google; it comes back to `next` (or her
 * stash), or to `/signin?error=…` if anything goes wrong.
 */
export function GoogleButton({ next }: GoogleButtonProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onClick() {
    if (busy) return
    setBusy(true)
    setError(null)
    const errorPage = next ? `/signin?next=${encodeURIComponent(next)}` : '/signin'
    try {
      const { error } = await signIn.social({ provider: 'google', callbackURL: safeNext(next), errorCallbackURL: errorPage })
      // On success the page is already leaving for Google, so leave the button busy.
      if (error) {
        setError(googleErrorMessage(error.code ?? ''))
        setBusy(false)
      }
    } catch {
      setError(googleErrorMessage(''))
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" className={`btn block ${styles.google}`} onClick={onClick} disabled={busy}>
        <span className={styles.gmark} aria-hidden="true">
          G
        </span>
        {busy ? 'Opening Google…' : 'Continue with Google'}
      </button>
      {error && (
        <p className={styles.formError} role="alert">
          {error}
        </p>
      )}
    </>
  )
}
