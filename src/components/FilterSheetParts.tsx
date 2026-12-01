import { useId, type ReactNode } from 'react'
import { isDateStr } from '../lib/dates'
import styles from './FilterSheetParts.module.css'

// Pieces shared by the stash's and the projects' "Sort and filter" sheets.

export function ToggleChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={styles.toggle} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  )
}

interface ChoiceGroupProps<T extends string> {
  label: string
  value: T | null
  options: [T | null, string][]
  onPick: (value: T | null) => void
  hint?: string
}

/** One choice from a few, as toggle chips (prototype `.togglechip`). */
export function ChoiceGroup<T extends string>({ label, value, options, onPick, hint }: ChoiceGroupProps<T>) {
  const labelId = useId()
  const hintId = useId()
  return (
    <div className="field">
      <span className="lbl" id={labelId}>
        {label}
      </span>
      <div className="chips" role="group" aria-labelledby={labelId} aria-describedby={hint ? hintId : undefined}>
        {options.map(([v, text]) => (
          <ToggleChip key={text} on={value === v} onClick={() => onPick(v)}>
            {text}
          </ToggleChip>
        ))}
      </div>
      {hint && (
        <span className="hint" id={hintId}>
          {hint}
        </span>
      )}
    </div>
  )
}

interface MoreFiltersProps {
  open: boolean
  onToggle: (open: boolean) => void
  children: ReactNode
}

/** "More filters" with a + / − box before the words (prototype `.more`). */
export function MoreFilters({ open, onToggle, children }: MoreFiltersProps) {
  return (
    <details className={styles.more} open={open} onToggle={(e) => onToggle(e.currentTarget.open)}>
      <summary>More filters</summary>
      <div className={styles.moreBody}>{children}</div>
    </details>
  )
}

/** Two fields side by side from 420px. */
export function FieldPair({ children }: { children: ReactNode }) {
  return <div className={styles.grid2}>{children}</div>
}

/** A labelled group of fields (a range), without the fieldset's border. */
export function RangeGroup({ legend, hint, children }: { legend: string; hint?: string; children: ReactNode }) {
  const hintId = useId()
  return (
    <fieldset className={styles.range} aria-describedby={hint ? hintId : undefined}>
      <legend className="lbl">{legend}</legend>
      {children}
      {hint && (
        <span className="hint" id={hintId}>
          {hint}
        </span>
      )}
    </fieldset>
  )
}

/** Two short fields side by side even on a phone ("At least" / "At most"). */
export function NarrowPair({ children }: { children: ReactNode }) {
  return <div className={styles.pair}>{children}</div>
}

interface DateRangeProps {
  legend: string
  from: string | null
  to: string | null
  onChange: (from: string | null, to: string | null) => void
}

/** From / To dates, both days included. */
export function DateRange({ legend, from, to, onChange }: DateRangeProps) {
  const fromId = useId()
  const toId = useId()
  const pick = (value: string) => (isDateStr(value) ? value : null)
  return (
    <RangeGroup legend={legend}>
      <FieldPair>
        <div className="field">
          <label htmlFor={fromId}>From</label>
          <input id={fromId} type="date" value={from ?? ''} max={to ?? undefined} onChange={(e) => onChange(pick(e.target.value), to)} />
        </div>
        <div className="field">
          <label htmlFor={toId}>To</label>
          <input id={toId} type="date" value={to ?? ''} min={from ?? undefined} onChange={(e) => onChange(from, pick(e.target.value))} />
        </div>
      </FieldPair>
    </RangeGroup>
  )
}

interface SheetActionsProps {
  /** "Show 3 fabrics". */
  showLabel: string
  onShow: () => void
  onClear: () => void
}

/** "Show N …" and Clear, kept in view at the bottom of the sheet. */
export function SheetActions({ showLabel, onShow, onClear }: SheetActionsProps) {
  return (
    <div className={styles.actions}>
      <button type="button" className={`btn primary ${styles.show}`} onClick={onShow}>
        {showLabel}
      </button>
      <button type="button" className="btn" onClick={onClear}>
        Clear
      </button>
    </div>
  )
}
