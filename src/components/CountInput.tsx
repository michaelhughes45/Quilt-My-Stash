import type { ComponentProps, ReactNode } from 'react'
import { stepCount } from '../lib/fabricDraft'
import styles from './CountInput.module.css'

interface CountInputProps {
  id: string
  label: string
  value: string
  onChange: (text: string) => void
  fieldProps: Pick<ComponentProps<'input'>, 'aria-invalid' | 'aria-describedby'> & { 'data-field': string }
  error?: ReactNode
}

/** A whole-number count with big − / + buttons (prototype `.stepper`), for precut packs. */
export function CountInput({ id, label, value, onChange, fieldProps, error }: CountInputProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={styles.stepper}>
        <button type="button" aria-label="One less" onClick={() => onChange(stepCount(value, -1))}>
          −
        </button>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="done"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          {...fieldProps}
        />
        <button type="button" aria-label="One more" onClick={() => onChange(stepCount(value, 1))}>
          +
        </button>
      </div>
      {error}
    </div>
  )
}
