import { componentInputSchema, componentUpdateSchema } from '../src/lib/validations/projects.js'
import { requireUser } from './_lib/auth.js'
import { transaction } from './_lib/db.js'
import { json, methods, parse, readJson, requireBodyId, requireId } from './_lib/http.js'
import { addComponent, deleteComponent, updateComponent } from './_lib/projectQueries.js'

/**
 * /api/components: a project's items. Each reply is the whole project (as GET /api/projects?id=).
 * POST `{ projectId, component, label?, unit, qtyNeeded? }` → add (201) · PUT ?id= → amount, unit,
 * name · DELETE ?id= → remove. Items of finished projects can't change (409).
 */
export default methods({
  async POST(req) {
    const user = await requireUser(req)
    const body = await readJson(req)
    const projectId = requireBodyId(body, 'projectId')
    const input = parse(componentInputSchema, body)
    return json(201, { data: await transaction((db) => addComponent(db, user.id, projectId, input)) })
  },

  async PUT(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    const input = parse(componentUpdateSchema, await readJson(req))
    return json(200, { data: await transaction((db) => updateComponent(db, user.id, id, input)) })
  },

  async DELETE(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    return json(200, { data: await transaction((db) => deleteComponent(db, user.id, id)) })
  },
})
