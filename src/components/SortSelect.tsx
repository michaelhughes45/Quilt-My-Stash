import { useId } from 'react'
import type { SortChoice, SortDir } from '../lib/filters'
import { ArrowDownIcon, ArrowUpIcon } from './icons'
import styles from './SortSelect.module.css'

interface SortSelectProps<K extends string> {
  sort: SortChoice<K>
  /** The sort keys in menu order, with the words she sees. */
  options: Readonly<Record<K, string>>
  /** Which way each key sorts first (newest / biggest first, or A to Z). */
  firstDir: (key: K) => SortDir
  onChange: (sort: SortChoice<K>) => void
  /** Show "Sort by" above it and let the dropdown fill the width (in the "Sort and filter" sheet). */
  inSheet?: boolean
}

/** "Sort: Date added" with a button to reverse the order (prototype `stashSortSelect` + `.sortbox`). */
export function SortSelect<K extends string>({ sort, options, firstDir, onChange, inSheet = false }: SortSelectProps<K>) {
  const id = useId()
  const reversed = sort.dir !== firstDir(sort.sort)
  const isKey = (value: string): value is K => Object.hasOwn(options, value)
  const control = (
    <div className={styles.box}>
      <select
        id={id}
        className={`${styles.sel} ${inSheet ? styles.fill : ''}`}
        data-autofocus={inSheet || undefined}
        value={sort.sort}
        onChange={(e) => {
          const next = e.target.value
          if (isKey(next)) onChange({ sort: next, dir: firstDir(next) })
        }}
      >
        {(Object.entries(options) as [K, string][]).map(([key, label]) => (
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
