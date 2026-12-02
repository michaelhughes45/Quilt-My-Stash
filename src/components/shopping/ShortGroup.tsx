import type { ShortFabric } from '../../lib/shopping'
import { Swatch } from '../stash/Swatch'
import styles from './Shopping.module.css'

/** "Your stash is short": fabric set aside for more than she has (prototype `.shortlist`). */
export function ShortGroup({ fabrics }: { fabrics: ShortFabric[] }) {
  if (!fabrics.length) return null
  return (
    <section className={styles.group} aria-labelledby="shop-short">
      <div className={styles.head}>
        <h2 id="shop-short" className={styles.name}>
          Your stash is short
        </h2>
        <p className={styles.headNote}>More of these is set aside for projects than you have.</p>
      </div>
      <ul className={styles.list}>
        {fabrics.map((f) => (
          <li key={f.fabricId} className={`${styles.row} ${styles.short}`}>
            <span className={styles.tick}>
              <Swatch fabricId={f.fabricId} size="row" />
              <span className={styles.text}>
                <b>{f.label}</b>
                <span className={styles.more}>{f.more}</span>
                <small className={styles.hint}>{f.setAsideFor}</small>
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
