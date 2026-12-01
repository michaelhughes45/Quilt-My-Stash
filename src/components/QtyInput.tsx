import type { ComponentProps, ReactNode } from 'react'
import { addYards, yardsPreview } from '../lib/fabricDraft'
import { formatQty, QUICK_YARDS } from '../lib/fractions'
import styles from './QtyInput.module.css'

interface QtyInputProps {
  id: string
  label: string
  /** Exactly what she typed ("1 1/2"); read with parseQty only on save. */
  value: string
  onChange: (text: string) => void
  /** From `useForm().field(...)`: data-field, aria-invalid, aria-describedby. */
  fieldProps: Pick<ComponentProps<'input'>, 'aria-invalid' | 'aria-describedby'> & { 'data-field': string }
  hintId: string
  /** The error message under the field, if any. */
  error?: ReactNode
}

/**
 * Yards, typed as fractions. A plain text keyboard (`inputmode="decimal"` has no space or slash),
 * the quick +¼ +½ +¾ +1 Clear buttons in one row, and the amount read back in words.
 */
export function QtyInput({ id, label, value, onChange, fieldProps, hintId, error }: QtyInputProps) {
  const preview = yardsPreview(value)

  function clear() {
    onChange('')
    document.getElementById(id)?.focus()
  }

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode="text"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        placeholder="e.g. 1 1/2"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={styles.input}
        {...fieldProps}
      />
      {error}
      <div className={styles.quick}>
        {QUICK_YARDS.map((amount) => (
          <button
            key={amount}
            type="button"
            aria-label={`Add ${formatQty(amount)} yard`}
            onClick={() => onChange(addYards(value, amount))}
          >
            +{formatQty(amount)}
          </button>
        ))}
        <button type="button" onClick={clear}>
          Clear
        </button>
      </div>
      <span id={hintId} className="hint">
        Fractions are fine: 1 1/2, 3/4 or 1.5
      </span>
      {preview && !error && <span className={styles.preview}>{preview}</span>}
    </div>
  )
}
