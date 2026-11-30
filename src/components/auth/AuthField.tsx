import type { InputHTMLAttributes, ReactNode } from 'react'
import styles from './Auth.module.css'

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  error?: string
  children?: ReactNode
}

/**
 * A labelled input with its error under it. The error is only linked with `aria-describedby`
 * while it's shown, and `aria-invalid` is always set so screen readers don't guess.
 */
export function AuthField({ id, label, error, children, ...input }: AuthFieldProps) {
  const errorId = `${id}-error`
  return (
    <div className={`field ${styles.field}`}>
      <label htmlFor={id}>{label}</label>
      <input id={id} name={id} aria-invalid={error ? 'true' : 'false'} aria-describedby={error ? errorId : undefined} {...input} />
      {error && (
        <p id={errorId} className="err">
          {error}
        </p>
      )}
      {children}
    </div>
  )
}
