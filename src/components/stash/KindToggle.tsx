import type { FabricKind } from '../../types/fabrics'
import styles from '../Segmented.module.css'

const KINDS: [FabricKind, string][] = [
  ['precut', 'Precut'],
  ['yardage', 'Yardage'],
]

interface KindToggleProps {
  value: FabricKind
  onChange: (kind: FabricKind) => void
}

/** Precut or Yardage, as two joined plain buttons (prototype `.seg`). */
export function KindToggle({ value, onChange }: KindToggleProps) {
  return (
    <div className={styles.seg} role="group" aria-label="Kind of fabric">
      {KINDS.map(([kind, label]) => (
        <button
          key={kind}
          type="button"
          className={value === kind ? styles.on : undefined}
          aria-pressed={value === kind}
          onClick={() => onChange(kind)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
