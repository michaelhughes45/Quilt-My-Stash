import { Link, useSearchParams } from 'react-router'
import { AuthField } from '../components/auth/AuthField'
import { GoogleButton } from '../components/auth/GoogleButton'
import { OrDivider } from '../components/auth/OrDivider'
import styles from '../components/auth/Auth.module.css'
import { useAuthForm } from '../components/auth/useAuthForm'
import { signUp } from '../lib/authClient'
import { authErrorMessage } from '../lib/authErrors'
import { PASSWORD_MIN, signUpSchema } from '../lib/validations/auth'

/**
 * `/signup`. Until email confirmation arrives (spec 06) a new account is signed in straight away,
 * and `RedirectIfSignedIn` takes her to her stash.
 */
export default function SignUp() {
  const [params] = useSearchParams()
  const next = params.get('next')
  const { errors, formError, busy, onSubmit } = useAuthForm(signUpSchema, async ({ name, email, password }) => {
    const { error } = await signUp.email({ name, email, password })
    return error ? authErrorMessage(error) : null
  })

  return (
    <>
      <div className={styles.photo} aria-hidden="true" />
      <div className={styles.card}>
        <h1>Create your account</h1>
        <GoogleButton next={next} />
        <OrDivider />
        <form className={styles.form} onSubmit={onSubmit} noValidate>
          <AuthField id="name" label="Your name" autoComplete="name" enterKeyHint="next" required error={errors.name} />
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
            autoComplete="new-password"
            enterKeyHint="done"
            minLength={PASSWORD_MIN}
            required
            error={errors.password}
          >
            {!errors.password && <p className="hint">At least {PASSWORD_MIN} characters.</p>}
          </AuthField>
          {formError && (
            <p className={styles.formError} role="alert">
              {formError}
            </p>
          )}
          <button className="btn primary block" type="submit" disabled={busy}>
            {busy ? 'Creating your account…' : 'Create account'}
          </button>
        </form>
        <p className="muted">
          Already have an account? <Link to={next ? `/signin?next=${encodeURIComponent(next)}` : '/signin'}>Sign in</Link>
        </p>
      </div>
    </>
  )
}
