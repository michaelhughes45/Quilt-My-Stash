import { Link } from 'react-router'
import { useOnline } from '../../hooks/useOnline'
import { fabricTitle } from '../../lib/fabricText'
import { allocationQty, alreadyHaveItems, shortNote } from '../../lib/projectPage'
import { isTempId } from '../../lib/projectCache'
import { componentLabel } from '../../lib/projectTypes'
import { isCovered } from '../../lib/stash'
import type { Fabric } from '../../types/fabrics'
import type { Allocation, ProjectComponent } from '../../types/projects'
import { Swatch } from '../stash/Swatch'
import styles from './ProjectItems.module.css'

interface AlreadyHaveListProps {
  components: ProjectComponent[]
  /** The fabrics set aside for this project (with their stash totals). */
  fabrics: ReadonlyMap<string, Fabric>
  onChange: (item: ProjectComponent, allocation: Allocation) => void
}

/** "Already have" (prototype `.have`): each item with fabric set aside, the fabric and amount, and Change. */
export function AlreadyHaveList({ components, fabrics, onChange }: AlreadyHaveListProps) {
  const haves = alreadyHaveItems(components)

  return (
    <section className={styles.section} aria-labelledby="already-have">
      <div className={styles.head}>
        {/* Focus moves here after setting fabric aside, where the change shows. */}
        <h2 id="already-have" tabIndex={-1}>
          Already have <span className={styles.count}>({haves.length})</span>
        </h2>
      </div>
      {haves.length ? (
        <ul className={styles.list}>
          {haves.map((item) => (
            <HaveRow key={item.id} item={item} fabrics={fabrics} onChange={(a) => onChange(item, a)} />
          ))}
        </ul>
      ) : (
        <p className={styles.note}>Nothing picked from your stash yet. Use "Pick from stash" above.</p>
      )}
    </section>
  )
}

function HaveRow({ item, fabrics, onChange }: { item: ProjectComponent; fabrics: ReadonlyMap<string, Fabric>; onChange: (a: Allocation) => void }) {
  const online = useOnline()
  const short = item.allocations.some((a) => {
    const f = a.fabricId ? fabrics.get(a.fabricId) : undefined
    return f && shortNote(f)
  })
  const label = componentLabel(item)

  return (
    <li className={`${styles.item} ${styles.have} ${short ? styles.short : ''}`}>
      <span className={styles.label}>
        {label}
        {!isCovered(item) && <span className={styles.part}> (part)</span>}
        {short && <span className="visually-hidden">. Your stash is short.</span>}
      </span>
      <ul className={styles.allocs}>
        {item.allocations.map((a) => {
          const f = a.fabricId ? fabrics.get(a.fabricId) : undefined
          const note = f && shortNote(f)
          const title = f ? fabricTitle(f) : (a.fabricSnapshot ?? 'Fabric')
          return (
            <li key={a.id} className={styles.alloc}>
              <Swatch fabricId={a.fabricId ?? a.fabricSnapshot ?? a.id} size="row" />
              <span className={styles.al}>
                {f ? <Link to={`/stash/${f.id}`}>{title}</Link> : <span className={styles.fabricName}>{title}</span>}
                <small>{allocationQty(a, f, item)} set aside</small>
                {note && <small className={styles.shortnote}>{note}</small>}
              </span>
              <button
                type="button"
                className="btn small"
                onClick={() => onChange(a)}
                disabled={isTempId(a.id) || !f || !online}
                aria-label={`Change ${title} for ${label.toLowerCase()}`}
              >
                Change
              </button>
            </li>
          )
        })}
      </ul>
    </li>
  )
}

/** A finished project's "Fabric used" (prototype): what each item used, kept even when the fabric is gone. */
export function FabricUsedList({ components, fabrics }: { components: ProjectComponent[]; fabrics: ReadonlyMap<string, Fabric> }) {
  const used = alreadyHaveItems(components)
  return (
    <section className={styles.section} aria-labelledby="fabric-used">
      <div className={styles.head}>
        <h2 id="fabric-used">Fabric used</h2>
      </div>
      {used.length ? (
        <ul className={styles.list}>
          {used.map((item) => (
            <li key={item.id} className={`${styles.item} ${styles.have}`}>
              <span className={styles.label}>{componentLabel(item)}</span>
              <ul className={styles.allocs}>
                {item.allocations.map((a) => {
                  const f = a.fabricId ? fabrics.get(a.fabricId) : undefined
                  const title = a.fabricSnapshot ?? (f ? fabricTitle(f) : 'Fabric')
                  return (
                    <li key={a.id} className={styles.alloc}>
                      <Swatch fabricId={a.fabricId ?? a.fabricSnapshot ?? a.id} size="row" />
                      <span className={styles.al}>
                        <span className={styles.fabricName}>{title}</span>
                        <small>
                          {allocationQty({ qty: a.qtyDeducted ?? a.qty }, f, item)} used{f ? '' : ' · no longer in stash'}
                        </small>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.note}>No fabric was recorded.</p>
      )}
    </section>
  )
}
