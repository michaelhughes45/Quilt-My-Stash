import { useId, useState, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router'
import { useSession } from '../../lib/authClient'
import { signOutAndForget } from '../../lib/signOut'
import { getThemeChoice, setThemeChoice, subscribeTheme, type ThemeChoice } from '../../lib/theme'
import { MenuIcon, SignOutIcon } from '../icons'
import { useInstallPrompt } from '../../hooks/useInstallPrompt'
import { InstallApp } from '../InstallApp'
import { Sheet } from '../Sheet'
import styles from './AppMenu.module.css'

const APPEARANCE: readonly [ThemeChoice, string][] = [
  ['auto', 'Automatic'],
  ['light', 'Light'],
  ['dark', 'Dark'],
]

/** Menu button in the header and its sheet: Appearance, Install on your phone and Sign out. */
export function AppMenu() {
  const [open, setOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')
  const choice = useSyncExternalStore(subscribeTheme, getThemeChoice)
  const { data } = useSession()
  const appearanceId = useId()
  const installId = useId()
  const installed = useInstallPrompt().installed
  const navigate = useNavigate()

  async function onSignOut() {
    setSigningOut(true)
    setError('')
    // flushSync: the signed-in page is gone from the screen before the cache is emptied.
    if (await signOutAndForget(() => navigate('/signin', { replace: true, flushSync: true }))) return
    setSigningOut(false)
    setError("That didn't work. Check your signal and try again.")
  }

  return (
    <>
      <button type="button" className="iconbtn" aria-label="Menu" onClick={() => setOpen(true)}>
        <MenuIcon />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Menu">
        {data && <p className="muted">Signed in as {data.user.email}</p>}
        <div className="field">
          <span className="lbl" id={appearanceId}>
            Appearance
          </span>
          <div className={styles.seg} role="group" aria-labelledby={appearanceId}>
            {APPEARANCE.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={choice === value ? styles.on : undefined}
                aria-pressed={choice === value}
                onClick={() => setThemeChoice(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="hint">Automatic follows your phone's setting.</span>
        </div>
        {!installed && (
          <section className="field" aria-labelledby={installId}>
            <span className="lbl" id={installId}>
              Install on your phone
            </span>
            <InstallApp />
          </section>
        )}
        <div className={styles.list}>
          <button type="button" className="btn danger" onClick={onSignOut} disabled={signingOut}>
            <SignOutIcon /> {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
        </div>
      </Sheet>
    </>
  )
}
