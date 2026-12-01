import { STATUS_WORDS } from '../../lib/filters'
import type { ProjectStatus } from '../../types/projects'
import styles from './StatusPill.module.css'

/** "Planned", "In progress" or "Finished" in a small coloured box (prototype `.pill`). */
export function StatusPill({ status }: { status: ProjectStatus }) {
  return <span className={`${styles.pill} ${styles[status]}`}>{STATUS_WORDS[status]}</span>
}
