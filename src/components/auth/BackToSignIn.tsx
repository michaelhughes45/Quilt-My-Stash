import { Link } from 'react-router'
import styles from './Auth.module.css'

/** The "‹ Sign in" link at the top of the forgot and reset pages, like the prototype's `.back`. */
export function BackToSignIn() {
  return (
    <Link to="/signin" className={styles.back}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m15 18-6-6 6-6" />
      </svg>
      Sign in
    </Link>
  )
}
