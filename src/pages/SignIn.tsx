import { Link, useNavigate, useSearchParams } from 'react-router'
import { AuthField } from '../components/auth/AuthField'
import { GoogleButton } from '../components/auth/GoogleButton'
import { OrDivider } from '../components/auth/OrDivider'
import styles from '../components/auth/Auth.module.css'
import { useAuthForm } from '../components/auth/useAuthForm'
import { signIn } from '../lib/authClient'
import { authErrorMessage, signInPageErrorMessage } from '../lib/authErrors'
import { signInSchema } from '../lib/validations/auth'

/**
 * `/signin`. On success the session updates and `RedirectIfSignedIn` sends her to `?next=` or her
 * stash. An unconfirmed account goes to `/check-email` (Better Auth has just sent a new link).
 */
export default function SignIn() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const next = params.get('next')
  // Set by Better Auth when a Google sign-in or a confirm-email link comes back with a problem.
  const linkError = params.get('error')
  const passwordChanged = params.get('reset') === '1'
  const { errors, formError, busy, onSubmit } = useAuthForm(signInSchema, async ({ email, password }) => {
    const { error } = await signIn.email({ email, password, rememberMe: true })
    if (error?.code === 'EMAIL_NOT_VERIFIED') {
      navigate('/check-email', { state: { email } })
      return null
    }
    return error ? authErrorMessage(error) : null
  })

  return (
    <>
      <div className={styles.photo} aria-hidden="true" />
      <div className={styles.card}>
        <h1>Welcome back</h1>
        {passwordChanged && (
          <p className={styles.success} role="status">
            Your password is changed. Sign in with your new password.
          </p>
        )}
        {linkError && (
          <p className={styles.formError} role="alert">
            {signInPageErrorMessage(linkError)}
          </p>
        )}
        <GoogleButton next={next} />
        <OrDivider />
        <form className={styles.form} onSubmit={onSubmit} noValidate>
          <AuthField
            id="email"
            label="Email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            placeholder="you@example.com"
            enterKeyHint="next"
            required
            error={errors.email}
          />
          <AuthField
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            enterKeyHint="done"
            required
            error={errors.password}
          >
            <Link to="/forgot-password" className={styles.forgot}>
              Forgot your password?
            </Link>
          </AuthField>
          {formError && (
            <p className={styles.formError} role="alert">
              {formError}
            </p>
          )}
          <button className="btn primary block" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="muted">
          New here? <Link to={next ? `/signup?next=${encodeURIComponent(next)}` : '/signup'}>Create an account</Link>
        </p>
      </div>
    </>
  )
}
