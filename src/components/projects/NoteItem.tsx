import { useEffect, useRef, useState, type FormEvent } from 'react'
import { NOTE_EDITOR_ID, noteButtonId, noteDateText } from '../../lib/notes'
import { NOTE_MAX, noteSchema } from '../../lib/validations/notes'
import type { Note } from '../../types/notes'
import { EditIcon, TrashIcon } from '../icons'
import styles from './NoteItem.module.css'

interface NoteItemProps {
  note: Note
  onEdit: () => void
}

/** One note (prototype `.note`): its date and its words as plain text. Tapping it edits it in place. */
export function NoteItem({ note, onEdit }: NoteItemProps) {
  return (
    <button type="button" id={noteButtonId(note.id)} className={styles.note} onClick={onEdit}>
      <span className={styles.date}>
        <span className="visually-hidden">Edit note from </span>
        {noteDateText(note)}
        <EditIcon />
      </span>
      <span className={styles.body}>{note.body}</span>
    </button>
  )
}

interface NoteEditorProps {
  /** The note being changed; none for a new note. */
  note?: Note
  saving: boolean
  /** A problem with the words from the server, shown under the box. */
  serverError?: string | null
  onSave: (body: string) => void
  onCancel: () => void
  onDelete?: () => void
  /** Whether what's in the box differs from the saved note (any words at all, for a new one). */
  onChanged: (changed: boolean) => void
}

/** A note open for writing (prototype `.note.editing`): the words, then Save, Cancel and Delete. */
export function NoteEditor({ note, saving, serverError, onSave, onCancel, onDelete, onChanged }: NoteEditorProps) {
  const [text, setText] = useState(note?.body ?? '')
  const [error, setError] = useState<string | null>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  const form = useRef<HTMLFormElement>(null)
  // Only one note is open at a time, so its box has one fixed id (focus is sent back to it).
  const id = NOTE_EDITOR_ID
  const errorId = `${id}-error`
  const shown = error ?? serverError ?? null

  // The cursor goes into the box, after the last word, and the whole note (with its buttons)
  // comes into view above the bottom nav.
  useEffect(() => {
    const el = box.current
    if (!el) return
    el.focus({ preventScroll: true })
    el.setSelectionRange(el.value.length, el.value.length)
    form.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  function submit(event: FormEvent) {
    event.preventDefault()
    const result = noteSchema.safeParse({ body: text })
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Please check the note.')
      box.current?.focus()
      return
    }
    if (note && result.data.body === note.body) return onCancel()
    onSave(result.data.body)
  }

  return (
    <form ref={form} className={styles.editing} onSubmit={submit} noValidate>
      <label htmlFor={id} className={styles.label}>
        {note ? `Note from ${noteDateText(note)}` : 'New note'}
      </label>
      <textarea
        ref={box}
        id={id}
        className={styles.box}
        value={text}
        maxLength={NOTE_MAX}
        onChange={(e) => {
          const next = e.target.value
          setText(next)
          setError(null)
          onChanged(note ? next !== note.body : next.trim() !== '')
        }}
        aria-invalid={shown ? true : undefined}
        aria-describedby={shown ? errorId : undefined}
      />
      {shown && (
        <p id={errorId} className="err">
          {shown}
        </p>
      )}
      <div className={styles.buttons}>
        <button type="submit" className="btn primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button type="button" className="btn" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        {onDelete && (
          <button type="button" className={`btn danger ${styles.delete}`} onClick={onDelete} disabled={saving}>
            <TrashIcon /> Delete
          </button>
        )}
      </div>
    </form>
  )
}
