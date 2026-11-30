import { categorySchema } from '../src/lib/validations/fabrics.js'
import { requireUser } from './_lib/auth.js'
import { isUniqueViolation, query, transaction, type Db } from './_lib/db.js'
import { checkCategoryLimit } from './_lib/fabricQueries.js'
import { HttpError, json, methods, parse, readJson, requireId } from './_lib/http.js'
import { toCategory, type CategoryRow } from './_lib/rows.js'

const NOT_FOUND = 'That category wasn’t found.'

function nameTaken(name: string): HttpError {
  return new HttpError(400, 'Please check the highlighted fields.', {
    name: [`You already have a category called “${name}”.`],
  })
}

async function createCategory(db: Db, userId: string, name: string) {
  await checkCategoryLimit(db, userId, 1)
  const [row] = await db<CategoryRow>(
    `insert into categories (user_id, name) values ($1, $2)
     on conflict (user_id, lower(name)) do nothing
     returning id, name, 0 as fabric_count`,
    [userId, name],
  )
  if (!row) throw nameTaken(name)
  return toCategory(row)
}

async function renameCategory(userId: string, id: string, name: string) {
  try {
    const [row] = await query<CategoryRow>(
      `with renamed as (
         update categories set name = $3 where id = $2 and user_id = $1 returning id, name
       )
       select r.id, r.name, (select count(*)::int from fabric_categories fc where fc.category_id = r.id) as fabric_count
         from renamed r`,
      [userId, id, name],
    )
    if (!row) throw new HttpError(404, NOT_FOUND)
    return toCategory(row)
  } catch (err) {
    if (isUniqueViolation(err)) throw nameTaken(name)
    throw err
  }
}

/**
 * /api/categories
 * GET → every category with its fabric count · POST → create (201)
 * PUT ?id= → rename · DELETE ?id= → delete (its fabrics stay, without it)
 */
export default methods({
  async GET(req) {
    const user = await requireUser(req)
    const rows = await query<CategoryRow>(
      `select c.id, c.name, count(fc.fabric_id)::int as fabric_count
         from categories c
         left join fabric_categories fc on fc.category_id = c.id
        where c.user_id = $1
        group by c.id
        order by lower(c.name)`,
      [user.id],
    )
    return json(200, { data: rows.map(toCategory) })
  },

  async POST(req) {
    const user = await requireUser(req)
    const { name } = parse(categorySchema, await readJson(req))
    const category = await transaction((db) => createCategory(db, user.id, name))
    return json(201, { data: category })
  },

  async PUT(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    const { name } = parse(categorySchema, await readJson(req))
    return json(200, { data: await renameCategory(user.id, id, name) })
  },

  async DELETE(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    const deleted = await query('delete from categories where id = $1 and user_id = $2 returning id', [id, user.id])
    if (deleted.length === 0) throw new HttpError(404, NOT_FOUND)
    return json(200, { data: { id } })
  },
})
