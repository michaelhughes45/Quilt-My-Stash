/**
 * Appearance: Automatic (follows the phone) / Light / Dark.
 * The choice is stored on the device and applied as `data-theme` on <html>.
 * The inline script in index.html applies it before first paint; keep the two in step
 * (same storage key, same values).
 */

export type ThemeChoice = 'auto' | 'light' | 'dark'

export const THEME_STORAGE_KEY = 'qms-theme'
export const THEME_CHANGE_EVENT = 'qms-themechange'

const DARK_QUERY = '(prefers-color-scheme: dark)'

/** Turns any stored value into a valid choice; anything unknown means Automatic. */
export function parseThemeChoice(value: unknown): ThemeChoice {
  return value === 'light' || value === 'dark' ? value : 'auto'
}

export function getThemeChoice(): ThemeChoice {
  try {
    return parseThemeChoice(localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    return 'auto'
  }
}

/** Applies a choice to <html> without storing it. */
export function applyThemeChoice(choice: ThemeChoice): void {
  const root = document.documentElement
  if (choice === 'auto') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', choice)
}

export function setThemeChoice(choice: ThemeChoice): void {
  try {
    if (choice === 'auto') localStorage.removeItem(THEME_STORAGE_KEY)
    else localStorage.setItem(THEME_STORAGE_KEY, choice)
  } catch {
    // Storage blocked: still switch the page, it just won't be remembered.
  }
  applyThemeChoice(choice)
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT))
}

export function systemPrefersDark(): boolean {
  return window.matchMedia(DARK_QUERY).matches
}

/** Whether a choice shows the dark palette, given the phone's own setting. */
export function resolvesToDark(choice: ThemeChoice, systemDark: boolean): boolean {
  return choice === 'auto' ? systemDark : choice === 'dark'
}

/**
 * What the header toggle should pick: the opposite of what's on screen.
 * If that matches the phone's setting, go back to Automatic instead of pinning it.
 */
export function nextToggleChoice(current: ThemeChoice, systemDark: boolean): ThemeChoice {
  const wantDark = !resolvesToDark(current, systemDark)
  return wantDark === systemDark ? 'auto' : wantDark ? 'dark' : 'light'
}

/** Subscribe to anything that can change the palette: a new choice, another tab, or the phone's setting. */
export function subscribeTheme(onChange: () => void): () => void {
  const media = window.matchMedia(DARK_QUERY)
  const onStorage = (e: StorageEvent) => {
    if (e.key !== THEME_STORAGE_KEY && e.key !== null) return
    applyThemeChoice(getThemeChoice())
    onChange()
  }
  media.addEventListener('change', onChange)
  window.addEventListener('storage', onStorage)
  window.addEventListener(THEME_CHANGE_EVENT, onChange)
  return () => {
    media.removeEventListener('change', onChange)
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(THEME_CHANGE_EVENT, onChange)
  }
}
