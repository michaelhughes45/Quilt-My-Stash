import { useEffect, useRef } from 'react'
import type { FilterChip } from '../lib/filters'
import { CloseIcon } from './icons'
import styles from './FilterChips.module.css'

interface FilterChipsProps {
  chips: FilterChip[]
  onRemove: (id: string) => void
  onClearAll: () => void
  /** Where focus goes when the last chip is gone (the Filters button). */
  onEmptied: () => void
}

/** The active filters as chips she can tap to remove, then "Clear all" (prototype `#stash-chips`). */
export function FilterChips({ chips, onRemove, onClearAll, onEmptied }: FilterChipsProps) {
  const listRef = useRef<HTMLUListElement>(null)
  // The removed chip's button disappears, so focus moves to the chip that took its place.
  const focusAfter = useRef<number | null>(null)

  useEffect(() => {
    const index = focusAfter.current
    if (index === null) return
    focusAfter.current = null
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('button[data-chip]')
    if (buttons?.length) buttons[Math.min(index, buttons.length - 1)].focus()
    else onEmptied()
  }, [chips, onEmptied])

  if (!chips.length) return null

  return (
    <ul ref={listRef} className={`chips ${styles.list}`} aria-label="Filters on">
      {chips.map((chip, i) => (
        <li key={chip.id}>
          <button
            type="button"
            data-chip
            className={`chip ${styles.remove}`}
            aria-label={`Remove filter: ${chip.label}`}
            onClick={() => {
              focusAfter.current = i
              onRemove(chip.id)
            }}
          >
            {chip.label} <CloseIcon />
          </button>
        </li>
      ))}
      <li>
        <button
          type="button"
          className={styles.clear}
          onClick={() => {
            focusAfter.current = 0
            onClearAll()
          }}
        >
          Clear all
        </button>
      </li>
    </ul>
  )
}
