import { Link, useSearchParams } from 'react-router'
import { AuthField } from '../components/auth/AuthField'
import { GoogleButton } from '../components/auth/GoogleButton'
import { OrDivider } from '../components/auth/OrDivider'
import styles from '../components/auth/Auth.module.css'
import { useAuthForm } from '../components/auth/useAuthForm'
import { signIn } from '../lib/authClient'
import { authErrorMessage, googleErrorMessage } from '../lib/authErrors'
import { signInSchema } from '../lib/validations/auth'

/** `/signin`. On success the session updates and `RedirectIfSignedIn` sends her to `?next=` or her stash. */
export default function SignIn() {
  const [params] = useSearchParams()
  const next = params.get('next')
  // Set by Better Auth when a Google sign-in comes back with a problem.
  const googleError = params.get('error')
  const { errors, formError, busy, onSubmit } = useAuthForm(signInSchema, async ({ email, password }) => {
    const { error } = await signIn.email({ email, password, rememberMe: true })
    return error ? authErrorMessage(error) : null
  })

  return (
    <>
      <div className={styles.photo} aria-hidden="true" />
      <div className={styles.card}>
        <h1>Welcome back</h1>
        {googleError && (
          <p className={styles.formError} role="alert">
            {googleErrorMessage(googleError)}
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
