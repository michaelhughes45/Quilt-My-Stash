import { useState } from 'react'
import { Link } from 'react-router'
import { AuthField } from '../components/auth/AuthField'
import styles from '../components/auth/Auth.module.css'
import { BackToSignIn } from '../components/auth/BackToSignIn'
import { useAuthForm } from '../components/auth/useAuthForm'
import { requestPasswordReset } from '../lib/authClient'
import { authErrorMessage } from '../lib/authErrors'
import { forgotPasswordSchema } from '../lib/validations/auth'

/**
 * `/forgot-password` (prototype `pageForgot`). The reply is the same whether or not the email has
 * an account; Better Auth sends the link in the background.
 */
export default function ForgotPassword() {
  const [sent, setSent] = useState(false)
  const { errors, formError, busy, onSubmit } = useAuthForm(forgotPasswordSchema, async ({ email }) => {
    const { error } = await requestPasswordReset({ email })
    if (error) return authErrorMessage(error)
    setSent(true)
    return null
  })

  return (
    <>
      <div className={styles.photo} aria-hidden="true" />
      <div className={styles.card}>
        <BackToSignIn />
        <h1>Forgot your password?</h1>
        {sent ? (
          <>
            <p className={styles.success} role="status">
              If that email has an account, we’ve sent a link to reset your password. Check your inbox, and your spam folder.
            </p>
            <p className="muted">The link works for 1 hour.</p>
            <Link className="btn block" to="/signin">
              Back to sign in
            </Link>
          </>
        ) : (
          <>
            <p>Type the email you signed up with. We’ll send you a link to choose a new password.</p>
            <form className={styles.form} onSubmit={onSubmit} noValidate>
              <AuthField
                id="email"
                label="Email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                placeholder="you@example.com"
                enterKeyHint="send"
                required
                error={errors.email}
              />
              {formError && (
                <p className={styles.formError} role="alert">
                  {formError}
                </p>
              )}
              <button className="btn primary block" type="submit" disabled={busy}>
                {busy ? 'Sending…' : 'Send me a link'}
              </button>
            </form>
          </>
        )}
      </div>
    </>
  )
}
