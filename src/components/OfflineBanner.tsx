import type { ReactNode } from 'react'
import { useOnline } from '../hooks/useOnline'
import { formatSavedAt } from '../lib/dates'
import styles from './OfflineBanner.module.css'

interface OfflineBannerProps {
  /** When the copy on screen was loaded (the query's `dataUpdatedAt`); 0 or missing when nothing is saved. */
  savedAt?: number
  /**
   * The phone says it's online but the last refresh never got an answer (one bar in a shop). Pass
   * `isNoSignal(error)` for a query whose refresh failed while it still has data.
   */
  weakSignal?: boolean
}

/**
 * While the phone has no connection: which saved copy she's looking at, or that there is none yet.
 * On a signal too weak to refresh: that the list may be out of date. Shows nothing otherwise.
 */
export function OfflineBanner({ savedAt, weakSignal = false }: OfflineBannerProps) {
  const online = useOnline()
  if (online && weakSignal && savedAt)
    return (
      <p className={styles.banner} role="status">
        <b>Weak signal.</b> Showing your list from {formatSavedAt(savedAt)}.
      </p>
    )
  if (online) return null
  return (
    <p className={styles.banner} role="status">
      <b>You're offline.</b>{' '}
      {savedAt ? `Showing your list from ${formatSavedAt(savedAt)}.` : 'Connect once to see your stash here.'}
    </p>
  )
}

/** Under a button that changes something: says why it's greyed out while offline. */
export function NeedsConnection() {
  const online = useOnline()
  return online ? null : <span className={styles.needs}>Needs a connection</span>
}

/**
 * Stands in for a link that changes something ("Add fabric") while offline: a greyed-out button with
 * the same words, and "Needs a connection" under it.
 */
export function OfflineButton({ className, label, children }: { className: string; label?: string; children: ReactNode }) {
  return (
    <span className={styles.offlineButton}>
      <button type="button" className={className} disabled aria-label={label}>
        {children}
      </button>
      <span className={styles.needs}>Needs a connection</span>
    </span>
  )
}
