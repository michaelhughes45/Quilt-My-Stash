import { useId } from 'react'
import { FABRIC_SORTS, firstDir, isFabricSortKey, type FabricSort } from '../../lib/sortFabrics'
import { ArrowDownIcon, ArrowUpIcon } from '../icons'
import styles from './SortSelect.module.css'

interface SortSelectProps {
  sort: FabricSort
  onChange: (sort: FabricSort) => void
}

/** "Sort: Date added" with a button to reverse the order (prototype `stashSortSelect` + `.sortbox`). */
export function SortSelect({ sort, onChange }: SortSelectProps) {
  const id = useId()
  const reversed = sort.dir !== firstDir(sort.sort)
  return (
    <div className={styles.box}>
      <label htmlFor={id} className="visually-hidden">
        Sort by
      </label>
      <select
        id={id}
        className={styles.sel}
        value={sort.sort}
        onChange={(e) => {
          const next = e.target.value
          if (isFabricSortKey(next)) onChange({ sort: next, dir: firstDir(next) })
        }}
      >
        {Object.entries(FABRIC_SORTS).map(([key, label]) => (
          <option key={key} value={key}>
            Sort: {label}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="iconbtn"
        aria-label="Reverse order"
        aria-pressed={reversed}
        onClick={() => onChange({ sort: sort.sort, dir: sort.dir === 'asc' ? 'desc' : 'asc' })}
      >
        {sort.dir === 'asc' ? <ArrowUpIcon /> : <ArrowDownIcon />}
      </button>
    </div>
  )
}
