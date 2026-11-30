import styles from './Auth.module.css'

/** The "or" line between the Google button and the email form. */
export function OrDivider() {
  return (
    <div className={styles.or} role="separator">
      or
    </div>
  )
}
