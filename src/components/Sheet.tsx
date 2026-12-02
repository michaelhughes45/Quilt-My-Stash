import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react'
import { CloseIcon } from './icons'
import styles from './Sheet.module.css'

interface SheetProps {
  open: boolean
  /** Called when she closes it: the × button, Escape, the phone's back gesture or a tap outside. Not called when `open` turns false. */
  onClose: () => void
  title: string
  children: ReactNode
  /** Hide the × button (ConfirmSheet has its own Cancel). */
  hideClose?: boolean
  /** Shown above the title (the Finished picture). */
  before?: ReactNode
}

// Safari doesn't support `closedby` yet, so a tap on the backdrop is handled by hand there.
const SUPPORTS_CLOSEDBY = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype

function isOutside(e: MouseEvent<HTMLDialogElement>, dialog: HTMLDialogElement): boolean {
  const r = dialog.getBoundingClientRect()
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
}

/**
 * Bottom sheet on phones, centred panel at ≥900px. A native modal `<dialog>`: the browser keeps
 * focus inside, closes it on Escape / back, and puts focus back on the button that opened it.
 */
export function Sheet({ open, onClose, title, children, hideClose = false, before }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  // Set when the parent closes it (open → false), so onClose only reports closes she started.
  const closingFromProp = useRef(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      // React's autoFocus runs at mount, before the dialog opens, so mark the first control with
      // data-autofocus instead. Without one, the browser focuses the first button (Close).
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    } else if (!open && dialog.open) {
      closingFromProp.current = true
      dialog.close()
    }
  }, [open])

  function handleClose() {
    if (closingFromProp.current) closingFromProp.current = false
    else onClose()
  }

  function onClick(e: MouseEvent<HTMLDialogElement>) {
    const dialog = ref.current
    if (SUPPORTS_CLOSEDBY || !dialog || e.target !== dialog) return
    if (isOutside(e, dialog)) dialog.close()
  }

  return (
    <dialog ref={ref} className={styles.sheet} aria-labelledby={titleId} closedby="any" onClose={handleClose} onClick={onClick}>
      <div className={styles.body}>
        <div className={styles.grab} aria-hidden="true" />
        {before}
        <div className={styles.head}>
          <h1 id={titleId} className={styles.title}>
            {title}
          </h1>
          {!hideClose && (
            <button type="button" className="iconbtn" aria-label="Close" onClick={() => ref.current?.close()}>
              <CloseIcon />
            </button>
          )}
        </div>
        {children}
      </div>
    </dialog>
  )
}
