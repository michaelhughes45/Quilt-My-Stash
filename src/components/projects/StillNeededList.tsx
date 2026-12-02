import { needText, stillNeededItems } from '../../lib/projectPage'
import { componentLabel } from '../../lib/projectTypes'
import type { ProjectComponent } from '../../types/projects'
import { EditIcon, StashIcon } from '../icons'
import styles from './ProjectItems.module.css'

interface StillNeededListProps {
  components: ProjectComponent[]
  onEdit: () => void
  onPick: (item: ProjectComponent) => void
}

/** "Still needed" (prototype `.need`): each item not fully covered, with how much more, and Pick from stash. */
export function StillNeededList({ components, onEdit, onPick }: StillNeededListProps) {
  const needs = stillNeededItems(components)

  return (
    <section className={styles.section} aria-labelledby="still-needed">
      <div className={styles.head}>
        <h2 id="still-needed" tabIndex={-1}>
          Still needed <span className={styles.count}>({needs.length})</span>
        </h2>
        <button type="button" className="btn small" onClick={onEdit}>
          <EditIcon /> Edit items
        </button>
      </div>
      {needs.length ? (
        <ul className={styles.list}>
          {needs.map((item) => (
            <NeedRow key={item.id} item={item} onPick={() => onPick(item)} />
          ))}
        </ul>
      ) : (
        <div className="empty">
          <b>Nothing left to find</b>
          <span className="muted">Every item has fabric from your stash.</span>
        </div>
      )}
    </section>
  )
}

function NeedRow({ item, onPick }: { item: ProjectComponent; onPick: () => void }) {
  const text = needText(item)
  const label = componentLabel(item)
  return (
    <li className={`${styles.item} ${styles.need}`}>
      <div className={styles.what}>
        <span className={styles.label}>{label}</span>
        {text ? (
          <span className={styles.detail}>
            <span className={styles.amount}>{text.need}</span>
            {text.of && ` ${text.of}`}
          </span>
        ) : (
          <span className={styles.detail}>
            Amount not set. Tap <i>Edit items</i> to set it.
          </span>
        )}
      </div>
      {text && (
        <button type="button" className="btn small" onClick={onPick} aria-label={`Pick from stash for ${label.toLowerCase()}`}>
          <StashIcon /> Pick from stash
        </button>
      )}
    </li>
  )
}
