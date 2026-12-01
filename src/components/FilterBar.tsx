import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { FilterChip } from '../lib/filters'
import { FilterChips } from './FilterChips'
import { FilterIcon, SearchIcon } from './icons'
import styles from './FilterBar.module.css'

const SEARCH_DELAY_MS = 200

interface FilterBarProps {
  /** The search as it is in the URL. */
  search: string
  /** Called about 200 ms after she stops typing, or at once on Enter. */
  onSearch: (q: string) => void
  searchLabel: string
  searchPlaceholder: string
  /** How many filters are on, shown on the Filters button. */
  filterCount: number
  onOpenFilters: () => void
  /** The sort dropdown; it joins the row from 620px (on phones it's in the sheet). */
  sort?: ReactNode
  chips: FilterChip[]
  onRemoveChip: (id: string) => void
  onClearAll: () => void
}

/**
 * Search and a "Filters" button on one row, the sort from 620px, and a chip for each filter that's
 * on (prototype `.filterbar.tight`). Shared by the stash and, later, projects.
 */
export function FilterBar(props: FilterBarProps) {
  const { search, onSearch, filterCount, onOpenFilters, sort, chips, onRemoveChip, onClearAll } = props
  const inputId = useId()
  const filtersButton = useRef<HTMLButtonElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // What she has typed. It follows the URL when the URL changes some other way (Clear, Back), but
  // not when the change is the search she just sent, so a slow update never undoes her typing.
  const [text, setText] = useState(search)
  const [seen, setSeen] = useState(search)
  const [sent, setSent] = useState(search)
  if (search !== seen) {
    setSeen(search)
    if (search !== sent) {
      setText(search)
      setSent(search)
    }
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  function send(q: string) {
    clearTimeout(timer.current)
    setSent(q)
    onSearch(q)
  }

  function onType(q: string) {
    setText(q)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => send(q), SEARCH_DELAY_MS)
  }

  const focusFilters = useCallback(() => filtersButton.current?.focus(), [])

  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        <form
          role="search"
          className={styles.search}
          onSubmit={(e) => {
            e.preventDefault()
            send(text)
            // Put the phone's keyboard away so she can see what matched.
            e.currentTarget.querySelector('input')?.blur()
          }}
        >
          <SearchIcon />
          <label htmlFor={inputId} className="visually-hidden">
            {props.searchLabel}
          </label>
          <input
            id={inputId}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={100}
            placeholder={props.searchPlaceholder}
            value={text}
            onChange={(e) => onType(e.target.value)}
          />
        </form>
        <button ref={filtersButton} type="button" className="btn" aria-haspopup="dialog" onClick={onOpenFilters}>
          <FilterIcon /> Filters
          {filterCount > 0 && (
            <>
              <span className={styles.badge} aria-hidden="true">
                {filterCount}
              </span>
              <span className="visually-hidden">, {filterCount} on</span>
            </>
          )}
        </button>
        {sort && <div className={styles.sort}>{sort}</div>}
      </div>
      <FilterChips
        chips={chips}
        onRemove={onRemoveChip}
        onClearAll={() => {
          // A search still waiting to be sent would otherwise come back after the clear.
          clearTimeout(timer.current)
          onClearAll()
        }}
        onEmptied={focusFilters}
      />
    </div>
  )
}
