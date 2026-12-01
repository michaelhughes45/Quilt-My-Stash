import { Link, useLocation } from 'react-router'
import { fabricFree, fabricKicker, fabricMeta, fabricQty, fabricSummary, fabricTitle } from '../../lib/fabricText'
import { isPositive } from '../../lib/fractions'
import { stashReturnState } from '../../lib/stashReturn'
import type { Fabric } from '../../types/fabrics'
import { ProjectsIcon } from '../icons'
import { Swatch } from './Swatch'
import styles from './StashCard.module.css'

/** One fabric on a phone (prototype `.fcard`). The whole card opens the fabric. */
export function StashCard({ fabric }: { fabric: Fabric }) {
  const meta = fabricMeta(fabric)
  const free = fabricFree(fabric)
  const short = free.label === 'Short by'
  const hasChips = fabric.categories.length > 0 || fabric.projectNames.length > 0
  const { search } = useLocation()

  return (
    <Link to={`/stash/${fabric.id}`} state={stashReturnState(search)} className={styles.link} aria-label={fabricSummary(fabric)}>
      <article className={styles.card}>
        <Swatch fabricId={fabric.id} />
        <div className={styles.body}>
          <span className={styles.kicker}>{fabricKicker(fabric)}</span>
          <h2 className={styles.title}>{fabricTitle(fabric)}</h2>
          {meta && <span className={styles.meta}>{meta}</span>}
          {hasChips && (
            <span className="chips">
              {fabric.categories.map((c) => (
                <span key={c.id} className="chip">
                  {c.name}
                </span>
              ))}
              {fabric.projectNames.map((name, i) => (
                <span key={`${i}-${name}`} className="chip proj">
                  <ProjectsIcon />
                  {name}
                </span>
              ))}
            </span>
          )}
        </div>
        <dl className={styles.nums}>
          <div>
            <dt>Have</dt>
            <dd>{fabricQty(fabric, fabric.qty)}</dd>
          </div>
          <div>
            <dt>Spoken for</dt>
            <dd>{isPositive(fabric.spokenFor) ? fabricQty(fabric, fabric.spokenFor) : '—'}</dd>
          </div>
          <div className={short ? styles.short : free.text === 'None' ? styles.none : undefined}>
            <dt>{free.label}</dt>
            <dd>{free.text}</dd>
          </div>
        </dl>
      </article>
    </Link>
  )
}
