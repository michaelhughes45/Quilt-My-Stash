import type { Fabric } from '../../types/fabrics'
import { CountInput } from '../CountInput'
import { FieldError } from '../FieldError'
import { QtyInput } from '../QtyInput'
import styles from './SetAsideAmount.module.css'

interface SetAsideAmountProps {
  id: string
  label: string
  fabric: Pick<Fabric, 'kind'>
  value: string
  onChange: (text: string) => void
  /** Under the field: "This project still needs 1 ½ yd." */
  hint?: string
  error?: string | null
  /** The amber "That's more than you have free…" (allowed, just said plainly). */
  warning?: string | null
  /** The cursor goes here when the sheet opens. */
  autoFocus?: boolean
}

/**
 * How much of a fabric to set aside, in the fabric's own unit: whole packs with − / + for precuts,
 * yards with +¼ +½ +¾ +1 for yardage.
 */
export function SetAsideAmount({ id, label, fabric, value, onChange, hint, error, warning, autoFocus }: SetAsideAmountProps) {
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const extraId = `${id}-more`
  const describedBy = [error ? errorId : undefined, hint || warning ? extraId : undefined].filter(Boolean).join(' ')
  const fieldProps = {
    'data-field': 'qty',
    'aria-invalid': error ? ('true' as const) : ('false' as const),
    'aria-describedby': describedBy || undefined,
    'data-autofocus': autoFocus || undefined,
  }
  const errorEl = <FieldError id={errorId} message={error ?? undefined} />

  return (
    <div className={styles.amount}>
      {fabric.kind === 'precut' ? (
        <CountInput id={id} label={label} value={value} onChange={onChange} fieldProps={fieldProps} error={errorEl} />
      ) : (
        <QtyInput
          id={id}
          label={label}
          value={value}
          onChange={onChange}
          fieldProps={{ ...fieldProps, 'aria-describedby': [hintId, describedBy].filter(Boolean).join(' ') }}
          hintId={hintId}
          error={error ? errorEl : undefined}
        />
      )}
      {/* Always there, so the warning is read out when it appears. */}
      <div id={extraId} className={styles.more} aria-live="polite">
        {hint && <p className={styles.hint}>{hint}</p>}
        {warning && <p className={styles.warning}>{warning}</p>}
      </div>
    </div>
  )
}
