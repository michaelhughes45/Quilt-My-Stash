import { formatDay, localToday } from './dates.js'
import type { Note } from '../types/notes.js'

/** The day a timestamp falls on here, as "Mar 3" (or "Nov 12, 2025" in another year). */
function dayOf(iso: string, now: Date): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  return formatDay(localToday(at), { now })
}

/**
 * The words above a note: "Mar 3", or "Mar 3 · edited Mar 5" once it was changed on a later day
 * (an edit the same day doesn't count). Days are the browser's own.
 */
export function noteDateText(note: Pick<Note, 'createdAt' | 'updatedAt'>, now: Date = new Date()): string {
  const created = dayOf(note.createdAt, now)
  const edited = dayOf(note.updatedAt, now)
  const sameDay = localToday(new Date(note.createdAt)) === localToday(new Date(note.updatedAt))
  return !edited || sameDay ? created : `${created} · edited ${edited}`
}

/** The id of a note's button on the project page, so focus can go back to it after saving. */
export const noteButtonId = (id: string) => `note-${id}`

/** The id of the open note's box (only one note is open at a time). */
export const NOTE_EDITOR_ID = 'note-editor'
