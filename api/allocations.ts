import { allocationCreateSchema, allocationUpdateSchema } from '../src/lib/validations/projects.js'
import { requireUser } from './_lib/auth.js'
import { transaction } from './_lib/db.js'
import { json, methods, parse, readJson, requireBodyId, requireId } from './_lib/http.js'
import { addAllocation, deleteAllocation, updateAllocation } from './_lib/projectQueries.js'

/**
 * /api/allocations: stash fabric set aside for a project's item. Each reply is the whole project
 * (as GET /api/projects?id=). POST `{ componentId, fabricId, qty }` → set aside (201; may be more
 * than she has) · PUT ?id= `{ qty }` → new amount · DELETE ?id= → put it back in the stash.
 */
export default methods({
  async POST(req) {
    const user = await requireUser(req)
    const body = await readJson(req)
    const componentId = requireBodyId(body, 'componentId')
    const fabricId = requireBodyId(body, 'fabricId')
    const { qty } = parse(allocationCreateSchema, body)
    return json(201, { data: await transaction((db) => addAllocation(db, user.id, componentId, fabricId, qty)) })
  },

  async PUT(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    const { qty } = parse(allocationUpdateSchema, await readJson(req))
    return json(200, { data: await transaction((db) => updateAllocation(db, user.id, id, qty)) })
  },

  async DELETE(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    return json(200, { data: await transaction((db) => deleteAllocation(db, user.id, id)) })
  },
})
