import { useId } from 'react'
import { FABRIC_SORTS, firstDir, isFabricSortKey, type FabricSort } from '../../lib/filters'
import { ArrowDownIcon, ArrowUpIcon } from '../icons'
import styles from './SortSelect.module.css'

interface SortSelectProps {
  sort: FabricSort
  onChange: (sort: FabricSort) => void
  /** Show "Sort by" above it and let the dropdown fill the width (in the "Sort and filter" sheet). */
  inSheet?: boolean
}

/** "Sort: Date added" with a button to reverse the order (prototype `stashSortSelect` + `.sortbox`). */
export function SortSelect({ sort, onChange, inSheet = false }: SortSelectProps) {
  const id = useId()
  const reversed = sort.dir !== firstDir(sort.sort)
  const control = (
    <div className={styles.box}>
      <select
        id={id}
        className={`${styles.sel} ${inSheet ? styles.fill : ''}`}
        data-autofocus={inSheet || undefined}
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
  if (inSheet)
    return (
      <div className="field">
        <label htmlFor={id}>Sort by</label>
        {control}
      </div>
    )
  return (
    <>
      <label htmlFor={id} className="visually-hidden">
        Sort by
      </label>
      {control}
    </>
  )
}
