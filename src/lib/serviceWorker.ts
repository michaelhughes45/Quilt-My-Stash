import { registerSW } from 'virtual:pwa-register'

/** Set just before the reload that brings in a new version, so the app can say "Updated" afterwards. */
const UPDATED_KEY = 'qms-updated'

/**
 * Registers the service worker (installable app, works offline). A new version installs by itself and
 * the page reloads into it: no "update available" prompt to answer.
 */
export function startServiceWorker(): void {
  registerSW({
    immediate: true,
    onNeedReload() {
      try {
        sessionStorage.setItem(UPDATED_KEY, '1')
      } catch {
        // No storage: she just doesn't get the "Updated" note.
      }
      window.location.reload()
    },
  })
}

/** True once after the reload into a new version. */
export function takeUpdatedNote(): boolean {
  try {
    if (sessionStorage.getItem(UPDATED_KEY) !== '1') return false
    sessionStorage.removeItem(UPDATED_KEY)
    return true
  } catch {
    return false
  }
}
