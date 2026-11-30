import { useSyncExternalStore } from 'react'
import { getThemeChoice, nextToggleChoice, resolvesToDark, setThemeChoice, subscribeTheme, systemPrefersDark } from '../lib/theme'

function readIsDark(): boolean {
  return resolvesToDark(getThemeChoice(), systemPrefersDark())
}

const ICON_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

function SunIcon() {
  return (
    <svg {...ICON_PROPS}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
    </svg>
  )
}

/** Header button: switches to the opposite of what's on screen (moon in light mode, sun in dark). */
export function ThemeToggle() {
  const isDark = useSyncExternalStore(subscribeTheme, readIsDark)
  const label = `Switch to ${isDark ? 'light' : 'dark'} mode`

  return (
    <button
      type="button"
      className="iconbtn"
      aria-label={label}
      title={label}
      onClick={() => setThemeChoice(nextToggleChoice(getThemeChoice(), systemPrefersDark()))}
    >
      {isDark ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}
