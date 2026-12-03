import { useOnline } from '../../hooks/useOnline'
import { needText, stillNeededItems } from '../../lib/projectPage'
import { componentLabel } from '../../lib/projectTypes'
import type { ProjectComponent } from '../../types/projects'
import { EditIcon, StashIcon } from '../icons'
import { NeedsConnection } from '../OfflineBanner'
import styles from './ProjectItems.module.css'

interface StillNeededListProps {
  components: ProjectComponent[]
  onEdit: () => void
  onPick: (item: ProjectComponent) => void
}

/** "Still needed" (prototype `.need`): each item not fully covered, with how much more, and Pick from stash. */
export function StillNeededList({ components, onEdit, onPick }: StillNeededListProps) {
  const needs = stillNeededItems(components)
  const online = useOnline()

  return (
    <section className={styles.section} aria-labelledby="still-needed">
      <div className={styles.head}>
        <h2 id="still-needed" tabIndex={-1}>
          Still needed <span className={styles.count}>({needs.length})</span>
        </h2>
        <span>
          <button type="button" className="btn small" onClick={onEdit} disabled={!online}>
            <EditIcon /> Edit items
          </button>
          <NeedsConnection />
        </span>
      </div>
      {needs.length ? (
        <ul className={styles.list}>
          {needs.map((item) => (
            <NeedRow key={item.id} item={item} online={online} onPick={() => onPick(item)} />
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

function NeedRow({ item, online, onPick }: { item: ProjectComponent; online: boolean; onPick: () => void }) {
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
        <button type="button" className="btn small" onClick={onPick} disabled={!online} aria-label={`Pick from stash for ${label.toLowerCase()}`}>
          <StashIcon /> Pick from stash
        </button>
      )}
    </li>
  )
}
