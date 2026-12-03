import { useInstallPrompt } from '../../hooks/useInstallPrompt'
import { InstallApp } from '../InstallApp'
import styles from './InstallTip.module.css'

/** The Welcome page's "put it on your home screen" card. Hidden once the app is installed. */
export function InstallTip() {
  if (useInstallPrompt().installed) return null
  return (
    <section className={`card ${styles.tip}`}>
      <h2>Put it on your phone's home screen</h2>
      <InstallApp />
    </section>
  )
}
