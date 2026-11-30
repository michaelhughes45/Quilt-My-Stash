import { Link, useNavigate, useSearchParams } from 'react-router'
import { AuthField } from '../components/auth/AuthField'
import { GoogleButton } from '../components/auth/GoogleButton'
import { OrDivider } from '../components/auth/OrDivider'
import styles from '../components/auth/Auth.module.css'
import { useAuthForm } from '../components/auth/useAuthForm'
import { signUp } from '../lib/authClient'
import { authErrorMessage } from '../lib/authErrors'
import { PASSWORD_MIN, signUpSchema } from '../lib/validations/auth'

/**
 * `/signup`. A new email account isn't signed in until its email is confirmed: Better Auth sends
 * the link and she goes to `/check-email`. (An email that already has an account gets the same
 * reply, so sign-up never says who has an account.)
 */
export default function SignUp() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const next = params.get('next')
  const { errors, formError, busy, onSubmit } = useAuthForm(signUpSchema, async ({ name, email, password }) => {
    const { error } = await signUp.email({ name, email, password })
    if (error) return authErrorMessage(error)
    navigate('/check-email', { state: { email } })
    return null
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
