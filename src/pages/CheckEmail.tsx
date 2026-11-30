import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import styles from '../components/auth/Auth.module.css'
import { sendVerificationEmail } from '../lib/authClient'
import { authErrorMessage } from '../lib/authErrors'

const WAIT_SECONDS = 60

/** The address sign-up or sign-in passed along in the router state (kept across a reload). */
function emailFromState(state: unknown): string | null {
  if (state && typeof state === 'object' && 'email' in state && typeof state.email === 'string') return state.email
  return null
}

/**
 * `/check-email`: shown after email sign-up, and when someone signs in to an account whose email
 * isn't confirmed yet (Better Auth has just sent a link either way). Matches the prototype's
 * `pageCheckEmail`.
 */
export default function CheckEmail() {
  const email = emailFromState(useLocation().state)
  // A link was just sent, so "Send it again" waits a minute first, as after every send.
  const [wait, setWait] = useState(WAIT_SECONDS)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (wait <= 0) return
    const timer = setTimeout(() => setWait((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  async function resend() {
    if (!email || busy || wait > 0) return
    setBusy(true)
    setError(null)
    try {
      const { error } = await sendVerificationEmail({ email })
      if (error) {
        setError(authErrorMessage(error))
      } else {
        setNote('Sent. It can take a minute to arrive.')
        setWait(WAIT_SECONDS)
      }
    } catch {
      setError(authErrorMessage({ status: 0 }))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className={styles.photo} aria-hidden="true" />
      <div className={styles.card}>
        <div className={styles.mailmark} aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3.5 6.5 8.5 7 8.5-7" />
          </svg>
        </div>
        <h1 className={styles.center}>Check your email</h1>
        {email ? (
          <>
            <p>We’ve sent a link to</p>
            <p className={styles.sentTo}>
              <b>{email}</b>
            </p>
          </>
        ) : (
          <p>We’ve sent a link to confirm your email.</p>
        )}
        <p>Tap the link in that email to finish signing up. It works for 24 hours.</p>
        <p className="muted">Can’t find it? Look in your spam or junk folder too.</p>
        {email ? (
          <>
            <button type="button" className="btn block" onClick={resend} disabled={busy || wait > 0}>
              {busy ? 'Sending…' : wait > 0 ? `Send it again (${wait})` : 'Send it again'}
            </button>
            <p className={styles.sentNote} role="status">
              {wait > 0 ? note : ''}
            </p>
          </>
        ) : (
          <p className="muted">Need a new link? Sign in and we’ll send one.</p>
        )}
        {error && (
          <p className={styles.formError} role="alert">
            {error}
          </p>
        )}
        <Link className="btn block" to="/signin">
          Back to sign in
        </Link>
      </div>
    </>
  )
}
