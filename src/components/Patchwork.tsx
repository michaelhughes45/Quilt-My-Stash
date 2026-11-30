import { patchwork, type Swatch } from '../lib/swatches'
import styles from './Patchwork.module.css'

interface PatchworkProps {
  swatches: readonly Swatch[]
  cols?: number
  rows?: number
  /** Checkered between the other fabrics, like a quilt's background fabric. */
  background?: Swatch | null
  className?: string
}

/** A made-up patchwork picture from a project's fabrics (decorative). */
export function Patchwork({ swatches, cols = 6, rows = 4, background, className }: PatchworkProps) {
  const cells = patchwork(swatches, cols, rows, background)
  return (
    <div
      className={`${styles.patch} ${className ?? ''}`}
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}
      aria-hidden="true"
    >
      {cells.map((cell, i) => (
        <span key={i} style={cell} />
      ))}
    </div>
  )
}
