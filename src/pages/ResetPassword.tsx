import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { AuthField } from '../components/auth/AuthField'
import styles from '../components/auth/Auth.module.css'
import { BackToSignIn } from '../components/auth/BackToSignIn'
import { useAuthForm } from '../components/auth/useAuthForm'
import { resetPassword } from '../lib/authClient'
import { authErrorMessage, RESET_LINK_EXPIRED } from '../lib/authErrors'
import { PASSWORD_MIN, resetPasswordSchema } from '../lib/validations/auth'

/** Shown for a missing, invalid, expired or used link, with a way to ask for a new one. */
function LinkExpired() {
  return (
    <>
      <p className={styles.formError} role="alert">
        {RESET_LINK_EXPIRED}
      </p>
      <p>You can ask for a new link. It works for 1 hour.</p>
      <Link className="btn primary block" to="/forgot-password">
        Send me a new link
      </Link>
    </>
  )
}

/**
 * `/reset-password?token=…`, reached from the email link after Better Auth has checked the token
 * (a bad one arrives as `?error=INVALID_TOKEN`). Saving signs out every device, then she signs in.
 */
export default function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token')
  const [expired, setExpired] = useState(!token || params.has('error'))
  const [show, setShow] = useState(false)
  const { errors, formError, busy, onSubmit } = useAuthForm(resetPasswordSchema, async ({ password }) => {
    if (!token) return null
    const { error } = await resetPassword({ newPassword: password, token })
    if (error?.code === 'INVALID_TOKEN') {
      setExpired(true)
      return null
    }
    if (error) return authErrorMessage(error)
    navigate('/signin?reset=1', { replace: true })
    return null
  })
  const type = show ? 'text' : 'password'

  return (
    <>
      <div className={styles.photo} aria-hidden="true" />
      <div className={styles.card}>
        <BackToSignIn />
        <h1>Choose a new password</h1>
        {expired ? (
          <LinkExpired />
        ) : (
          <form className={styles.form} onSubmit={onSubmit} noValidate>
            <AuthField
              id="password"
              label="New password"
              type={type}
              autoComplete="new-password"
              enterKeyHint="next"
              minLength={PASSWORD_MIN}
              required
              error={errors.password}
            >
              {!errors.password && <p className="hint">At least {PASSWORD_MIN} characters.</p>}
            </AuthField>
            <AuthField
              id="confirm"
              label="Type it again"
              type={type}
              autoComplete="new-password"
              enterKeyHint="done"
              required
              error={errors.confirm}
            />
            <button type="button" className={`btn ${styles.showToggle}`} aria-pressed={show} onClick={() => setShow((s) => !s)}>
              {show ? 'Hide passwords' : 'Show passwords'}
            </button>
            {formError && (
              <p className={styles.formError} role="alert">
                {formError}
              </p>
            )}
            <button className="btn primary block" type="submit" disabled={busy}>
              {busy ? 'Saving…' : 'Save new password'}
            </button>
          </form>
        )}
      </div>
    </>
  )
}
