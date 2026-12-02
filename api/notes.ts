import { noteSchema } from '../src/lib/validations/notes.js'
import { requireUser } from './_lib/auth.js'
import { query, transaction } from './_lib/db.js'
import { json, methods, parse, readJson, requireBodyId, requireId } from './_lib/http.js'
import { createNote, deleteNote, listNotes, updateNote } from './_lib/noteQueries.js'

/**
 * /api/notes: a project's notes. GET ?projectId= → newest first · POST `{ projectId, body }` → add
 * (201) · PUT ?id= `{ body }` → change · DELETE ?id= → remove. Owned through the project.
 */
export default methods({
  async GET(req) {
    const user = await requireUser(req)
    const projectId = requireId(req, 'projectId')
    return json(200, { data: await listNotes(query, user.id, projectId) })
  },

  async POST(req) {
    const user = await requireUser(req)
    const body = await readJson(req)
    const projectId = requireBodyId(body, 'projectId')
    const input = parse(noteSchema, body)
    return json(201, { data: await transaction((db) => createNote(db, user.id, projectId, input.body)) })
  },

  async PUT(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    const input = parse(noteSchema, await readJson(req))
    return json(200, { data: await transaction((db) => updateNote(db, user.id, id, input.body)) })
  },

  async DELETE(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    return json(200, { data: await transaction((db) => deleteNote(db, user.id, id)) })
  },
})
