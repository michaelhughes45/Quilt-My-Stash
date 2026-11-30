import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ToastContext } from '../hooks/useToast'
import styles from './Toast.module.css'

const SHOW_FOR_MS = 2600
// Keep the words while it fades out (0.2s), then clear them so the same message is announced again next time.
const CLEAR_AFTER_MS = SHOW_FOR_MS + 250

/**
 * Holds the one toast for the whole app. It sits under the header, not above the bottom nav,
 * so it never covers her thumb. The live region is always in the page so screen readers hear it.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('')
  const [visible, setVisible] = useState(false)
  const hideTimer = useRef<number | undefined>(undefined)
  const clearTimer = useRef<number | undefined>(undefined)

  const show = useCallback((text: string) => {
    window.clearTimeout(hideTimer.current)
    window.clearTimeout(clearTimer.current)
    setMessage(text)
    setVisible(true)
    hideTimer.current = window.setTimeout(() => setVisible(false), SHOW_FOR_MS)
    clearTimer.current = window.setTimeout(() => setMessage(''), CLEAR_AFTER_MS)
  }, [])

  useEffect(
    () => () => {
      window.clearTimeout(hideTimer.current)
      window.clearTimeout(clearTimer.current)
    },
    [],
  )

  return (
    <ToastContext value={show}>
      {children}
      <div className={`${styles.toast} ${visible ? styles.show : ''}`} role="status" aria-live="polite">
        {message}
      </div>
    </ToastContext>
  )
}
