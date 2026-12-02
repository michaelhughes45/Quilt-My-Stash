import { z } from 'zod'

export const NOTE_MAX = 5000

const EMPTY = 'Please write something in the note.'

/** A note's text: trimmed, 1 to 5,000 characters. Shared by the notes list and `api/notes.ts`. */
export const noteSchema = z.object({
  body: z
    .string({ error: EMPTY })
    .trim()
    .min(1, EMPTY)
    .max(NOTE_MAX, `Please keep a note to ${NOTE_MAX.toLocaleString('en-US')} characters or fewer.`),
})

export type NoteInput = z.output<typeof noteSchema>
