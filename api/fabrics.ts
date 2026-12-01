import { fabricSchema } from '../src/lib/validations/fabrics.js'
import { requireUser } from './_lib/auth.js'
import { query, transaction } from './_lib/db.js'
import { createFabric, deleteFabric, getFabric, listFabrics, updateFabric } from './_lib/fabricQueries.js'
import { HttpError, json, methods, parse, readJson, requireId } from './_lib/http.js'

const hasId = (req: Request) => new URL(req.url).searchParams.has('id')

/**
 * /api/fabrics
 * GET → every fabric, newest first · GET ?id= → one · POST → create (201)
 * PUT ?id= → update · DELETE ?id= → delete (taking it off unfinished projects' items)
 */
export default methods({
  async GET(req) {
    const user = await requireUser(req)
    if (hasId(req)) return json(200, { data: await getFabric(query, user.id, requireId(req)) })
    return json(200, { data: await listFabrics(query, user.id) })
  },

  async POST(req) {
    const user = await requireUser(req)
    const input = parse(fabricSchema, await readJson(req))
    const dateAdded = input.dateAdded ?? input.today
    if (!dateAdded) {
      throw new HttpError(400, 'Please check the highlighted fields.', { dateAdded: ['Please pick the date you got it.'] })
    }
    const fabric = await transaction((db) => createFabric(db, user.id, input, dateAdded))
    return json(201, { data: fabric })
  },

  async PUT(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    const input = parse(fabricSchema, await readJson(req))
    const fabric = await transaction((db) => updateFabric(db, user.id, id, input))
    return json(200, { data: fabric })
  },

  async DELETE(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    await transaction((db) => deleteFabric(db, user.id, id))
    return json(200, { data: { id } })
  },
})
