import { formatQtyUnit } from '../../lib/fractions'
import { SAMPLE_SHOPPING } from '../../lib/sampleData'
import { PeekCard } from './PeekCard'
import styles from './PeekShopping.module.css'

/** "Take the list to the shop": a ruled notepad whose items tick off for show. Nothing is saved. */
export function PeekShopping() {
  const pad = (
    <ul className={styles.pad}>
      {SAMPLE_SHOPPING.map((item, i) => (
        <li key={i}>
          <label>
            <input type="checkbox" />
            <span>
              <b>{formatQtyUnit(item.qty, item.unit)}</b> {item.what}
            </span>
          </label>
        </li>
      ))}
    </ul>
  )

  return (
    <PeekCard title="Take the list to the shop" picture={pad}>
      Everything your projects still need, in one list. Tick things off as you buy them.
    </PeekCard>
  )
}
