import { LIMITS, limitMessage } from '../../src/lib/limits.js'
import type { Note } from '../../src/types/notes.js'
import type { Db } from './db.js'
import { HttpError } from './http.js'
import { toNote, type NoteRow } from './rows.js'

// Notes are owned through their project: every query joins projects and checks user_id (the
// session's id, never one from the request).

const PROJECT_NOT_FOUND = 'That project wasn’t found.'
const NOTE_NOT_FOUND = 'That note wasn’t found.'

const NOTE_COLUMNS = 'n.id, n.project_id, n.body, n.created_at, n.updated_at'

/** A note changing counts as the project changing ("Last updated" on Projects). */
function touch(db: Db, projectId: string) {
  return db('update projects set updated_at = now() where id = $1', [projectId])
}

/** A project's notes, newest first, or a 404 when the project doesn't exist or isn't hers. */
export async function listNotes(db: Db, userId: string, projectId: string): Promise<Note[]> {
  const [project] = await db('select id from projects where id = $1 and user_id = $2', [projectId, userId])
  if (!project) throw new HttpError(404, PROJECT_NOT_FOUND)
  const rows = await db<NoteRow>(
    `select ${NOTE_COLUMNS} from project_notes n
      where n.project_id = $1
      order by n.created_at desc, n.id`,
    [projectId],
  )
  return rows.map(toNote)
}

/**
 * Adds a note. The project row is locked first, so two notes added at once can't both slip
 * under the per-project limit. Call inside a transaction.
 */
export async function createNote(db: Db, userId: string, projectId: string, body: string): Promise<Note> {
  const [project] = await db('select id from projects where id = $1 and user_id = $2 for update', [projectId, userId])
  if (!project) throw new HttpError(404, PROJECT_NOT_FOUND)
  const [{ n }] = await db<{ n: number }>('select count(*)::int as n from project_notes where project_id = $1', [projectId])
  if (Number(n) >= LIMITS.notesPerProject) {
    throw new HttpError(400, `${limitMessage(LIMITS.notesPerProject, 'notes on a project')} Delete one to add another.`)
  }
  const [row] = await db<NoteRow>(
    `insert into project_notes as n (project_id, body) values ($1, $2)
     returning ${NOTE_COLUMNS}`,
    [projectId, body],
  )
  await touch(db, projectId)
  return toNote(row)
}

/** Changes a note's text (and its "edited" date). Call inside a transaction. */
export async function updateNote(db: Db, userId: string, id: string, body: string): Promise<Note> {
  const [row] = await db<NoteRow>(
    `update project_notes n set body = $3, updated_at = now()
       from projects p
      where n.id = $1 and p.id = n.project_id and p.user_id = $2
      returning ${NOTE_COLUMNS}`,
    [id, userId, body],
  )
  if (!row) throw new HttpError(404, NOTE_NOT_FOUND)
  await touch(db, row.project_id)
  return toNote(row)
}

/** Deletes a note. Call inside a transaction. */
export async function deleteNote(db: Db, userId: string, id: string): Promise<{ id: string }> {
  const [row] = await db<{ project_id: string }>(
    `delete from project_notes n
      using projects p
      where n.id = $1 and p.id = n.project_id and p.user_id = $2
      returning n.project_id`,
    [id, userId],
  )
  if (!row) throw new HttpError(404, NOTE_NOT_FOUND)
  await touch(db, row.project_id)
  return { id }
}
