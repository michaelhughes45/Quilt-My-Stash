import { projectCreateSchema, projectFinishSchema, projectUpdateSchema } from '../src/lib/validations/projects.js'
import { projectPhotoPrefix } from '../src/lib/photos.js'
import { requireUser } from './_lib/auth.js'
import { deleteBlobs, listBlobPaths } from './_lib/blob.js'
import { query, transaction } from './_lib/db.js'
import { HttpError, json, methods, parse, readJson, requireId } from './_lib/http.js'
import {
  createProject,
  deleteProject,
  finishProject,
  getProject,
  listProjects,
  requireOwnProject,
  updateProject,
} from './_lib/projectQueries.js'

const hasId = (req: Request) => new URL(req.url).searchParams.has('id')

/**
 * /api/projects
 * GET → every project with its items, most recently changed first · GET ?id= → one, with the
 * fabrics set aside for it · POST → create with its items (201) · POST ?id=&action=finish →
 * Finish project (with `today`): takes the fabric out of the stash and reports what changed ·
 * PUT ?id= → info, status and dates (with `today`) · DELETE ?id= → delete, photos included
 */
export default methods({
  async GET(req) {
    const user = await requireUser(req)
    if (hasId(req)) return json(200, { data: await getProject(query, user.id, requireId(req)) })
    return json(200, { data: await listProjects(query, user.id) })
  },

  async POST(req) {
    const user = await requireUser(req)
    const action = new URL(req.url).searchParams.get('action')
    if (action === 'finish') {
      const id = requireId(req)
      const { today } = parse(projectFinishSchema, await readJson(req))
      return json(200, { data: await transaction((db) => finishProject(db, user.id, id, today)) })
    }
    if (action !== null) throw new HttpError(404, 'Not found.')
    const input = parse(projectCreateSchema, await readJson(req))
    return json(201, { data: await transaction((db) => createProject(db, user.id, input)) })
  },

  async PUT(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    const input = parse(projectUpdateSchema, await readJson(req))
    return json(200, { data: await transaction((db) => updateProject(db, user.id, id, input)) })
  },

  async DELETE(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    await requireOwnProject(query, user.id, id)
    // Every file under the project's folder goes first (uploads never saved too). If that fails,
    // the project stays and she can try again, so no photo is left behind without its project.
    try {
      await deleteBlobs(await listBlobPaths(projectPhotoPrefix(id)))
    } catch (err) {
      console.error('Deleting a project’s photo files failed', err)
      throw new HttpError(502, 'We couldn’t delete this project’s photos just now, so the project is still here. Please try again.')
    }
    await deleteProject(query, user.id, id)
    return json(200, { data: { id } })
  },
})
