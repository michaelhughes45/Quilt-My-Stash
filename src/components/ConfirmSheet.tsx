import type { ReactNode } from 'react'
import { Sheet } from './Sheet'
import styles from './ConfirmSheet.module.css'

interface ConfirmSheetProps {
  open: boolean
  title: string
  /** Plain words: what will happen. A string or a few short paragraphs. */
  message: ReactNode
  confirmLabel: string
  /** The safe button's words. */
  cancelLabel?: string
  onConfirm: () => void
  /** Cancel, Escape, back or a tap outside. */
  onCancel: () => void
  /** `danger`: red outline for deleting. `thread`: the rust Finish colour. Otherwise the green primary. */
  tone?: 'primary' | 'danger' | 'thread'
  busy?: boolean
}

/** The in-page "Are you sure?". Never `window.confirm`. */
export function ConfirmSheet({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  tone = 'primary',
  busy = false,
}: ConfirmSheetProps) {
  // For anything that can't be undone, the safe button gets focus first.
  const safeFirst = tone !== 'primary'

  return (
    <Sheet open={open} onClose={onCancel} title={title} hideClose>
      <div className={styles.message}>{typeof message === 'string' ? <p>{message}</p> : message}</div>
      <div className={styles.buttons}>
        <button
          type="button"
          className={`btn ${tone} ${styles.confirm}`}
          onClick={onConfirm}
          disabled={busy}
          data-autofocus={safeFirst ? undefined : true}
        >
          {confirmLabel}
        </button>
        <button type="button" className="btn" onClick={onCancel} data-autofocus={safeFirst ? true : undefined}>
          {cancelLabel}
        </button>
      </div>
    </Sheet>
  )
}
