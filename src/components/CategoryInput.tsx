import { useId, useRef, useState, type ComponentProps, type KeyboardEvent } from 'react'
import { addCategoryName, unusedCategories } from '../lib/categoryNames'
import { CloseIcon } from './icons'
import styles from './CategoryInput.module.css'

interface CategoryInputProps {
  id: string
  /** The names on this fabric. New ones are created when the fabric is saved. */
  value: string[]
  onChange: (names: string[]) => void
  /** Every category she has. */
  existing: string[]
  fieldProps: Pick<ComponentProps<'input'>, 'aria-invalid' | 'aria-describedby'> & { 'data-field': string }
  /** The form's error for the list (from the schema or the server). */
  error?: string
  errorId: string
}

/**
 * Category chips with remove buttons, her other categories to tap, and a field that suggests her
 * categories as she types. Enter or "Add" puts the typed name on the fabric.
 */
export function CategoryInput({ id, value, onChange, existing, fieldProps, error, errorId }: CategoryInputProps) {
  const [typed, setTyped] = useState('')
  const [addError, setAddError] = useState<string | null>(null)
  const [said, setSaid] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const legendId = useId()
  const unused = unusedCategories(existing, value)
  const shownError = addError ?? error

  function change(names: string[], words: string) {
    onChange(names)
    setSaid(words)
    // The chip she tapped is gone, so the cursor waits in the field instead of jumping to the top.
    inputRef.current?.focus()
  }

  function add(name: string) {
    const result = addCategoryName(value, name, existing)
    if (result.error !== undefined) {
      setAddError(result.error)
      return
    }
    setAddError(null)
    setTyped('')
    if (result.names !== value) change(result.names, `Added ${result.names.at(-1)}.`)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    event.preventDefault()
    add(typed)
  }

  return (
    <fieldset className={styles.box} aria-labelledby={legendId}>
      <legend id={legendId} className={styles.legend}>
        Categories <span className="muted">(optional)</span>
      </legend>
      {value.length ? (
        <ul className="chips" aria-label="On this fabric">
          {value.map((name) => (
            <li key={name.toLowerCase()}>
              <button
                type="button"
                className={`chip ${styles.remove}`}
                aria-label={`Remove ${name}`}
                onClick={() => change(value.filter((n) => n !== name), `Removed ${name}.`)}
              >
                {name} <CloseIcon />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">None yet</p>
      )}
      {unused.length > 0 && (
        <ul className="chips" aria-label="Your other categories">
          {unused.map((name) => (
            <li key={name.toLowerCase()}>
              <button type="button" className={`chip ${styles.pick}`} aria-label={`Add ${name}`} onClick={() => add(name)}>
                + {name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className={styles.row}>
        <label htmlFor={id} className="visually-hidden">
          Category to add
        </label>
        <input
          ref={inputRef}
          id={id}
          list={listId}
          placeholder="Type a new category"
          autoComplete="off"
          enterKeyHint="done"
          value={typed}
          onChange={(e) => {
            setTyped(e.target.value)
            setAddError(null)
          }}
          onKeyDown={onKeyDown}
          {...fieldProps}
          aria-invalid={shownError ? 'true' : 'false'}
          aria-describedby={shownError ? errorId : undefined}
        />
        <button type="button" className="btn" onClick={() => add(typed)}>
          Add
        </button>
      </div>
      <datalist id={listId}>
        {unused.map((name) => (
          <option key={name.toLowerCase()} value={name} />
        ))}
      </datalist>
      {shownError && (
        <p id={errorId} className="err">
          {shownError}
        </p>
      )}
      <p className="visually-hidden" role="status">
        {said}
      </p>
    </fieldset>
  )
}
