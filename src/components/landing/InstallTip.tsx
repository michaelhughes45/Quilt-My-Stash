import { useState } from 'react'
import { installPlatform } from '../../lib/installPlatform'
import { ShareIcon } from '../icons'
import styles from './InstallTip.module.css'

/** How to put the app on the home screen: this phone's steps, or both on a computer. Spec 21 adds an Install button on Android. */
export function InstallTip() {
  const [platform] = useState(() => installPlatform(navigator.userAgent, navigator.maxTouchPoints))
  return (
    <section className={`card ${styles.tip}`}>
      <h2>Put it on your phone's home screen</h2>
      {platform !== 'iphone' && (
        <p>
          <b>Android:</b> in Chrome, tap the <b>⋮</b> menu, then <b>Install app</b>.
        </p>
      )}
      {platform !== 'android' && (
        <p>
          <b>iPhone:</b> in Safari, tap <b className={styles.share}>Share <ShareIcon /></b>, then <b>Add to Home Screen</b>.
        </p>
      )}
    </section>
  )
}
