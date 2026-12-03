import { Link } from 'react-router'
import { useOnline } from '../../hooks/useOnline'
import { shoppingReturnState, type ShoppingItem } from '../../lib/shopping'
import { PlusIcon } from '../icons'
import { OfflineButton } from '../OfflineBanner'
import styles from './Shopping.module.css'

interface ShoppingRowProps {
  item: ShoppingItem
  projectId: string
  projectName: string
  ticked: boolean
  onTick: (ticked: boolean) => void
}

/**
 * One thing to pick up (prototype `.shopitem`): a big tick box with the item, the amount still
 * missing and a size hint. Once ticked, "Add it to my stash" opens the fabric form filled in for it.
 */
export function ShoppingRow({ item, projectId, projectName, ticked, onTick }: ShoppingRowProps) {
  const id = `shop-${item.componentId}`
  const online = useOnline()
  return (
    <li className={`${styles.row} ${ticked ? styles.done : ''}`}>
      <label className={styles.tick} htmlFor={id}>
        <input id={id} type="checkbox" checked={ticked} onChange={(e) => onTick(e.target.checked)} />
        <span className={styles.text}>
          <b>{item.label}</b>
          {item.amount ? <span className={styles.amount}>{item.amount}</span> : <span className={styles.unset}>amount not set</span>}
          {item.hint && <small className={styles.hint}>{item.hint}</small>}
        </span>
      </label>
      {ticked && !online && (
        <OfflineButton className={`btn ${styles.add}`} label={`Add it to my stash: ${item.label.toLowerCase()} for ${projectName}`}>
          <PlusIcon /> Add it to my stash
        </OfflineButton>
      )}
      {ticked && online && (
        <Link
          to="/stash/new"
          state={shoppingReturnState({ projectId, componentId: item.componentId })}
          className={`btn ${styles.add}`}
          aria-label={`Add it to my stash: ${item.label.toLowerCase()} for ${projectName}`}
        >
          <PlusIcon /> Add it to my stash
        </Link>
      )}
    </li>
  )
}
