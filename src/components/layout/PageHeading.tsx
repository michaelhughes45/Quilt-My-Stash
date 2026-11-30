import type { ReactNode } from 'react'
import styles from './PageHeading.module.css'

interface PageHeadingProps {
  title: string
  /** A short line under the title ("12 fabrics"). */
  sub?: ReactNode
  /** Buttons on the right, like "Add fabric". */
  actions?: ReactNode
}

/** The page title, sewn on like a quilt label (solid panel with a dashed stitch line over the photo). */
export function PageHeading({ title, sub, actions }: PageHeadingProps) {
  return (
    <div className={`page-head ${styles.head}`}>
      <div>
        <h1>{title}</h1>
        {sub && <p className={styles.sub}>{sub}</p>}
      </div>
      {actions}
    </div>
  )
}
