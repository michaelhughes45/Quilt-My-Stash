import { useRef, type ChangeEvent, type ReactNode } from 'react'

interface PhotoInputProps {
  /** The button's words (and icon). */
  children: ReactNode
  className?: string
  disabled?: boolean
  onFile: (file: File) => void
  autoFocus?: boolean
}

/**
 * A button that opens the phone's "Take photo or choose from gallery" chooser
 * (`<input type="file" accept="image/*">`). A real button, so it works with the keyboard and
 * shows the focus ring; the file field itself stays out of sight and out of the tab order.
 */
export function PhotoInput({ children, className = 'btn', disabled, onFile, autoFocus }: PhotoInputProps) {
  const input = useRef<HTMLInputElement>(null)

  function chosen(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    // Cleared so choosing the same photo again still counts as a change.
    e.target.value = ''
    if (file) onFile(file)
  }

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={disabled}
        data-autofocus={autoFocus || undefined}
        onClick={() => input.current?.click()}
      >
        {children}
      </button>
      <input ref={input} type="file" accept="image/*" className="visually-hidden" tabIndex={-1} aria-hidden="true" onChange={chosen} />
    </>
  )
}
