import { useState } from 'react'
import { useInstallPrompt } from '../hooks/useInstallPrompt'
import { installPlatform, thisDevice } from '../lib/platform'
import { ShareIcon } from './icons'
import styles from './InstallApp.module.css'

/**
 * How to put the app on the home screen, shared by the Welcome page tip and the Menu. Android (and
 * Chrome on a computer) gets a big Install app button when Chrome offers it, or the ⋮ menu steps;
 * iPhone and iPad get Safari's Share steps; a computer gets both sets of steps. Shows nothing once
 * the app is installed.
 */
export function InstallApp() {
  const [platform] = useState(() => installPlatform(thisDevice()))
  const { installed, canPrompt, promptInstall } = useInstallPrompt()
  if (installed) return null
  const both = platform === 'both'

  return (
    <div className={styles.install}>
      {canPrompt && platform !== 'iphone' && (
        <button type="button" className={`btn primary ${styles.button}`} onClick={() => void promptInstall()}>
          Install app
        </button>
      )}
      {platform !== 'iphone' && !(canPrompt && platform === 'android') && (
        <p>
          {both && <b>Android: </b>}
          In Chrome, tap the <b>⋮</b> menu, then <b>Install app</b>.
        </p>
      )}
      {platform !== 'android' && (
        <p>
          {both && <b>iPhone or iPad: </b>}
          In Safari, tap{' '}
          <b className={styles.share}>
            Share <ShareIcon />
          </b>
          , then <b>Add to Home Screen</b>.
        </p>
      )}
    </div>
  )
}

