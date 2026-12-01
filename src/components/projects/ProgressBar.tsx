import type { CSSProperties } from 'react'
import styles from './ProgressBar.module.css'

/** How many items have fabric, as a bar (decorative: the words beside it say the same). */
export function ProgressBar({ covered, total }: { covered: number; total: number }) {
  const share = total > 0 ? Math.min(1, covered / total) : 0
  return (
    <div className={styles.bar} aria-hidden="true">
      <i style={{ '--share': share } as CSSProperties} />
    </div>
  )
}
