import { useState } from 'react'
import { useLeaveGuard } from '../../hooks/useLeaveGuard'
import { useNoteChange, useNotes, type NoteChange } from '../../hooks/useNotes'
import { useOnline } from '../../hooks/useOnline'
import { useToast } from '../../hooks/useToast'
import { ApiError } from '../../lib/api'
import { LIMITS, limitMessage } from '../../lib/limits'
import { NOTE_EDITOR_ID, noteButtonId } from '../../lib/notes'
import type { Note } from '../../types/notes'
import { ConfirmSheet } from '../ConfirmSheet'
import { PlusIcon } from '../icons'
import { NoteEditor, NoteItem } from './NoteItem'
import own from './NotesList.module.css'
import styles from './ProjectItems.module.css'

const ADD_BUTTON = 'add-note'

/** After the list has drawn, move focus to an element (the note just saved, Add note, or the heading). */
function focusSoon(id: string) {
  requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(id)?.focus()))
}

/** The note or its project is gone (deleted in another tab, say). */
const isGone = (err: unknown) => err instanceof ApiError && err.status === 404

/** The server's words about the note itself, to show under the box. */
function bodyError(err: unknown): string | null {
  return err instanceof ApiError ? (err.fieldErrors?.body?.[0] ?? null) : null
}

/**
 * The project's notes (prototype `pageProject` Notes): newest first, "Add note" opens a box at the
 * top, tapping a note edits it in place, Delete asks first.
 */
export function NotesList({ projectId }: { projectId: string }) {
  const notes = useNotes(projectId)
  const change = useNoteChange(projectId)
  const toast = useToast()
  const online = useOnline()
  // Which note is open: a note's id, 'new', or none.
  const [editing, setEditing] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  // The open note has words that aren't saved: don't let them be lost.
  const [changed, setChanged] = useState(false)
  const guard = useLeaveGuard(changed)
  const [deleting, setDeleting] = useState<Note | null>(null)
  // The note shown in the delete sheet, kept while it closes.
  const [lastDeleting, setLastDeleting] = useState<Note | null>(null)

  const list = notes.data ?? []

  function open(id: string | null) {
    setServerError(null)
    setChanged(false)
    setEditing(id)
  }

  /** Opens a note (or a new one), unless the open one has unsaved words: then she's sent back to it. */
  function tryOpen(id: string) {
    if (changed && editing !== id) {
      document.getElementById(NOTE_EDITOR_ID)?.focus()
      toast("Save or cancel the note you're writing first.")
      return
    }
    open(id)
  }

  function add() {
    if (list.length >= LIMITS.notesPerProject) {
      toast(`${limitMessage(LIMITS.notesPerProject, 'notes on a project')} Delete one to add another.`)
      return
    }
    tryOpen('new')
  }

  function cancel(id: string) {
    open(null)
    focusSoon(id === 'new' ? ADD_BUTTON : noteButtonId(id))
  }

  function save(what: NoteChange) {
    change.mutate(what, {
      onSuccess: (answer) => {
        open(null)
        focusSoon(noteButtonId(answer.id))
        toast(what.type === 'add' ? 'Note added' : 'Saved')
      },
      onError: (err) => {
        if (isGone(err)) open(null)
        else setServerError(bodyError(err))
        toast(err.message)
      },
    })
  }

  function askDelete(note: Note) {
    setLastDeleting(note)
    setDeleting(note)
  }

  function confirmDelete() {
    if (!deleting) return
    change.mutate(
      { type: 'delete', noteId: deleting.id },
      {
        onSuccess: () => {
          setDeleting(null)
          open(null)
          focusSoon('notes')
          toast('Note deleted')
        },
        onError: (err) => {
          setDeleting(null)
          if (isGone(err)) open(null)
          toast(err.message)
        },
      },
    )
  }

  let body
  if (notes.isPending && !online) body = <p className={styles.note}>Notes show here when you're back online.</p>
  else if (notes.isPending) body = <p className={styles.note} role="status">Getting your notes…</p>
  else if (notes.isError && !notes.data)
    body = (
      <div className={`${styles.note} ${own.problem}`} role="alert">
        <p>We couldn't load the notes. {notes.error.message}</p>
        <button type="button" className="btn small" onClick={() => notes.refetch()} disabled={notes.isFetching}>
          {notes.isFetching ? 'Trying…' : 'Try again'}
        </button>
      </div>
    )
  else if (!list.length && editing !== 'new')
    body = <p className={styles.note}>No notes yet. Jot down the pattern, changes you made, or who it's for.</p>
  else
    body = (
      <ul className={styles.list}>
        {editing === 'new' && (
          <li>
            <NoteEditor
              saving={change.isPending}
              serverError={serverError}
              onSave={(text) => save({ type: 'add', body: text })}
              onCancel={() => cancel('new')}
              onChanged={setChanged}
            />
          </li>
        )}
        {list.map((note) => (
          <li key={note.id}>
            {editing === note.id ? (
              <NoteEditor
                note={note}
                saving={change.isPending}
                serverError={serverError}
                onSave={(text) => save({ type: 'edit', noteId: note.id, body: text })}
                onCancel={() => cancel(note.id)}
                onDelete={() => askDelete(note)}
                onChanged={setChanged}
              />
            ) : (
              <NoteItem note={note} onEdit={() => tryOpen(note.id)} />
            )}
          </li>
        ))}
      </ul>
    )

  return (
    <section className={styles.section} aria-labelledby="notes">
      <div className={styles.head}>
        {/* Focus comes back here after a note is deleted. */}
        <h2 id="notes" tabIndex={-1}>
          Notes {notes.data && <span className={styles.count}>({list.length})</span>}
        </h2>
        <button type="button" id={ADD_BUTTON} className="btn small" onClick={add} disabled={!notes.data || editing === 'new' || !online}>
          <PlusIcon /> Add note
        </button>
      </div>
      {body}
      <ConfirmSheet
        open={deleting !== null}
        title="Delete this note?"
        message={
          lastDeleting ? (
            <>
              <p className={own.quote}>{lastDeleting.body}</p>
              <p>This can't be undone.</p>
            </>
          ) : (
            "This can't be undone."
          )
        }
        confirmLabel="Delete note"
        tone="danger"
        busy={change.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
      <ConfirmSheet
        open={guard.asking}
        title="Leave without saving?"
        message="Your note hasn't been saved. If you leave now, what you wrote will be lost."
        confirmLabel="Leave without saving"
        cancelLabel="Keep writing"
        tone="danger"
        onConfirm={guard.leave}
        onCancel={guard.stay}
      />
    </section>
  )
}
