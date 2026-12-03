import { useSyncExternalStore } from 'react'
import { isStandalone, thisDisplay } from '../lib/platform'

/** Chrome's install event (not in TypeScript's DOM types yet). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BeforeInstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

// Listened for as soon as the app loads: Chrome may offer the install before any page asks.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    // Our own Install app button is shown instead of Chrome's small bar.
    e.preventDefault()
    deferred = e as BeforeInstallPromptEvent
    notify()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    installed = true
    notify()
  })
}

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  return () => listeners.delete(onChange)
}

/**
 * Installing the app: whether it's already installed (opened from the home screen, or just installed),
 * and on Android / Chrome, the browser's own install prompt.
 */
export function useInstallPrompt() {
  const canPrompt = useSyncExternalStore(subscribe, () => deferred !== null)
  const justInstalled = useSyncExternalStore(subscribe, () => installed)

  async function promptInstall(): Promise<void> {
    const event = deferred
    if (!event) return
    // The event can only be used once; Chrome sends a new one if she can be asked again.
    deferred = null
    notify()
    await event.prompt()
  }

  return { installed: justInstalled || isStandalone(thisDisplay()), canPrompt, promptInstall }
}
