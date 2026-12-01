import type { ProjectView } from '../../lib/filters'
import styles from '../Segmented.module.css'

interface ViewToggleProps {
  value: ProjectView
  counts: Record<ProjectView, number>
  onChange: (view: ProjectView) => void
}

const VIEWS: [ProjectView, string][] = [
  ['ongoing', 'Ongoing'],
  ['finished', 'Finished'],
]

/** Ongoing | Finished, as two joined plain buttons with how many are in each (prototype `.seg`). */
export function ViewToggle({ value, counts, onChange }: ViewToggleProps) {
  return (
    <div className={styles.seg} role="group" aria-label="Which projects">
      {VIEWS.map(([view, label]) => (
        <button
          key={view}
          type="button"
          className={value === view ? styles.on : undefined}
          aria-pressed={value === view}
          onClick={() => onChange(view)}
        >
          {label} ({counts[view].toLocaleString('en-US')})
        </button>
      ))}
    </div>
  )
}
