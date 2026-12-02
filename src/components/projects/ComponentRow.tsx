import type { ComponentProps, ReactNode } from 'react'
import type { QtyUnit } from '../../types/fabrics'
import { TrashIcon } from '../icons'
import styles from './ComponentRow.module.css'
import { UnitSelect } from './UnitSelect'

/** From `useForm().field(...)`. */
export type FieldProps = Pick<ComponentProps<'input'>, 'aria-invalid' | 'aria-describedby'> & { 'data-field': string }

interface AmountProps {
  /** Unique per row ("np-backing"); the amount is `${id}-qty`, the unit `${id}-unit`. */
  id: string
  /** The item's name in words ("Backing", or "this item" for an unnamed other row). */
  itemName: string
  qtyText: string
  unit: QtyUnit
  onQty: (text: string) => void
  onUnit: (unit: QtyUnit) => void
  qtyField: FieldProps
  /** The amount's error, under the row. */
  error?: ReactNode
}

/** "Need [ 1 1/2 ] [yards]" (prototype `.npctl`). Blank is fine: the amount can come later. */
function Amount({ id, itemName, qtyText, unit, onQty, onUnit, qtyField, children }: AmountProps & { children?: ReactNode }) {
  return (
    <div className={styles.controls}>
      {children}
      <label htmlFor={`${id}-qty`} className={styles.need}>
        Need
      </label>
      <input
        id={`${id}-qty`}
        className={styles.qty}
        inputMode="text"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="next"
        placeholder="How much?"
        aria-label={`How much ${itemName.toLowerCase()} you need`}
        value={qtyText}
        onChange={(e) => onQty(e.target.value)}
        {...qtyField}
      />
      <UnitSelect id={`${id}-unit`} label={`Unit for ${itemName.toLowerCase()}`} value={unit} onChange={onUnit} />
    </div>
  )
}

interface ComponentRowProps extends AmountProps {
  required: boolean
  on: boolean
  onToggle: (on: boolean) => void
}

/**
 * One item from the type's template (prototype `.npitem`): a tick box with the item's name and
 * "Needed" or "Optional". Required items stay ticked; a ticked item shows its amount and unit.
 */
export function ComponentRow({ required, on, onToggle, error, ...amount }: ComponentRowProps) {
  const { id, itemName } = amount
  return (
    <li className={`${styles.row} ${on ? '' : styles.off}`}>
      <label className={styles.check} htmlFor={`${id}-on`}>
        <input
          id={`${id}-on`}
          type="checkbox"
          checked={on}
          // Not `disabled`: a disabled box is drawn grey, as if it weren't ticked. It stays in the tab
          // order and says it can't be changed; clicking it does nothing.
          aria-disabled={required || undefined}
          onClick={required ? (e) => e.preventDefault() : undefined}
          onChange={(e) => onToggle(e.target.checked)}
        />
        <span className={styles.name}>{itemName}</span>
        <small>{required ? 'Needed' : 'Optional'}</small>
      </label>
      {on && <Amount {...amount} />}
      {on && error}
    </li>
  )
}

interface OtherRowProps extends Omit<AmountProps, 'itemName'> {
  label: string
  onLabel: (label: string) => void
  labelField: FieldProps
  labelError?: ReactNode
  onRemove: () => void
}

/** An "other" item she added: what it is, how much, and a remove button. */
export function OtherRow({ label, onLabel, labelField, labelError, onRemove, error, ...amount }: OtherRowProps) {
  const { id } = amount
  const itemName = label.trim() || 'this item'
  return (
    <li className={styles.row}>
      <div className={styles.check}>
        <span className={styles.name}>Other item</span>
        <button type="button" className={`iconbtn ${styles.remove}`} onClick={onRemove} aria-label={`Remove ${itemName}`}>
          <TrashIcon />
        </button>
      </div>
      <Amount {...amount} itemName={itemName}>
        <input
          id={`${id}-label`}
          className={styles.label}
          aria-label="What is it?"
          placeholder="What is it? e.g. Handles"
          autoComplete="off"
          value={label}
          onChange={(e) => onLabel(e.target.value)}
          {...labelField}
        />
      </Amount>
      {labelError}
      {error}
    </li>
  )
}
