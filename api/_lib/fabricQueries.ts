import { LIMITS, limitMessage } from '../../src/lib/limits.js'
import type { FabricInput } from '../../src/lib/validations/fabrics.js'
import type { Fabric } from '../../src/types/fabrics.js'
import type { Db } from './db.js'
import { HttpError } from './http.js'
import { toFabric, type FabricRow } from './rows.js'

// Every query here is scoped by the session's user id ($1), never one from the request.

/**
 * A fabric with its spoken-for total and project names (fabric_summary) and its categories as a
 * JSON array (one query for the whole list).
 */
const SELECT_FABRIC = `
  select f.id, f.kind, f.precut_type, f.name, f.fabric_type, f.qty, f.collection, f.maker, f.notes,
         f.date_added::text as date_added, f.updated_at, f.spoken_for, f.project_names,
         coalesce(
           (select json_agg(json_build_object('id', c.id, 'name', c.name) order by lower(c.name))
              from fabric_categories fc
              join categories c on c.id = fc.category_id
             where fc.fabric_id = f.id),
           '[]'::json) as categories
    from fabric_summary f
   where f.user_id = $1`

const LIST_FABRICS = `${SELECT_FABRIC}
   order by f.date_added desc, f.created_at desc`

const ONE_FABRIC = `${SELECT_FABRIC}
     and f.id = $2`

/** Every fabric of the user, newest first. */
export async function listFabrics(db: Db, userId: string): Promise<Fabric[]> {
  const rows = await db<FabricRow>(LIST_FABRICS, [userId])
  return rows.map(toFabric)
}

const FABRICS_BY_ID = `${SELECT_FABRIC}
     and f.id = any($2::uuid[])
   order by f.date_added desc, f.created_at desc`

/** These fabrics of hers (others' ids are skipped), newest first. */
export async function listFabricsByIds(db: Db, userId: string, ids: string[]): Promise<Fabric[]> {
  if (ids.length === 0) return []
  const rows = await db<FabricRow>(FABRICS_BY_ID, [userId, ids])
  return rows.map(toFabric)
}

/** One fabric, or a 404 when it doesn't exist or isn't hers. */
export async function getFabric(db: Db, userId: string, id: string): Promise<Fabric> {
  const [row] = await db<FabricRow>(ONE_FABRIC, [userId, id])
  if (!row) throw new HttpError(404, 'That fabric wasn’t found.')
  return toFabric(row)
}

/** Throws the plain 400 when `current + adding` would pass `limit`. */
async function checkLimit(db: Db, countSql: string, userId: string, adding: number, limit: number, things: string) {
  const [{ n }] = await db<{ n: number }>(countSql, [userId])
  if (Number(n) + adding > limit) throw new HttpError(400, limitMessage(limit, things))
}

export function checkCategoryLimit(db: Db, userId: string, adding: number): Promise<void> {
  return checkLimit(db, 'select count(*)::int as n from categories where user_id = $1', userId, adding, LIMITS.categories, 'categories')
}

/**
 * The ids of these category names, creating the missing ones (matched in any capitals, so
 * "christmas" joins "Christmas"). Runs inside the fabric's transaction.
 */
export async function resolveCategories(db: Db, userId: string, names: string[]): Promise<string[]> {
  if (names.length === 0) return []
  const lowered = names.map((n) => n.toLowerCase())
  const findSql = 'select id, lower(name) as key from categories where user_id = $1 and lower(name) = any($2::text[])'
  const found = await db<{ id: string; key: string }>(findSql, [userId, lowered])
  const have = new Set(found.map((r) => r.key))
  const missing = names.filter((n) => !have.has(n.toLowerCase()))
  if (missing.length === 0) return found.map((r) => r.id)

  await checkCategoryLimit(db, userId, missing.length)
  // "do nothing" if another request created the same name a moment ago; the select below finds it.
  await db(
    `insert into categories (user_id, name)
     select $1, unnest($2::text[])
     on conflict (user_id, lower(name)) do nothing`,
    [userId, missing],
  )
  const all = await db<{ id: string }>(findSql, [userId, lowered])
  return all.map((r) => r.id)
}

async function setCategories(db: Db, fabricId: string, categoryIds: string[]): Promise<void> {
  if (categoryIds.length === 0) return
  await db(
    `insert into fabric_categories (fabric_id, category_id)
     select $1, unnest($2::uuid[])
     on conflict do nothing`,
    [fabricId, categoryIds],
  )
}

/** Inserts a fabric and its categories. Call inside a transaction. */
export async function createFabric(db: Db, userId: string, input: FabricInput, dateAdded: string): Promise<Fabric> {
  await checkLimit(db, 'select count(*)::int as n from fabrics where user_id = $1', userId, 1, LIMITS.fabrics, 'fabrics')
  const [{ id }] = await db<{ id: string }>(
    `insert into fabrics (user_id, kind, precut_type, name, fabric_type, qty, collection, maker, notes, date_added)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     returning id`,
    [userId, input.kind, input.precutType, input.name, input.fabricType, input.qty, input.collection, input.maker, input.notes, dateAdded],
  )
  await setCategories(db, id, await resolveCategories(db, userId, input.categoryNames))
  return getFabric(db, userId, id)
}

/** Updates a fabric and replaces its categories. Left-out `dateAdded` keeps the saved date. Call inside a transaction. */
export async function updateFabric(db: Db, userId: string, id: string, input: FabricInput): Promise<Fabric> {
  const updated = await db<{ id: string }>(
    `update fabrics
        set kind = $3, precut_type = $4, name = $5, fabric_type = $6, qty = $7, collection = $8,
            maker = $9, notes = $10, date_added = coalesce($11::date, date_added), updated_at = now()
      where id = $2 and user_id = $1
      returning id`,
    [userId, id, input.kind, input.precutType, input.name, input.fabricType, input.qty, input.collection, input.maker, input.notes, input.dateAdded ?? null],
  )
  if (updated.length === 0) throw new HttpError(404, 'That fabric wasn’t found.')
  await db('delete from fabric_categories where fabric_id = $1', [id])
  await setCategories(db, id, await resolveCategories(db, userId, input.categoryNames))
  return getFabric(db, userId, id)
}

/**
 * Deletes a fabric. Call inside a transaction. Fabric set aside for unfinished projects is taken
 * off those items first (they go back to Still needed). Rows Finish already deducted (finished
 * projects, or ones moved back to in progress) are history: they stay, with fabric_id set to null
 * by the foreign key (a partly deducted row keeps only what was used). 404 when it isn't hers.
 */
export async function deleteFabric(db: Db, userId: string, id: string): Promise<void> {
  const freed = await db<{ project_id: string }>(
    `delete from allocations a
      using project_components c, projects p
      where a.component_id = c.id and c.project_id = p.id
        and a.fabric_id = $1 and p.user_id = $2 and p.status <> 'finished'
        and a.qty_deducted is null
      returning c.project_id`,
    [id, userId],
  )
  // A row Finish took part of, with more set aside since it was moved back to in progress: keep
  // what was used (history) and drop the rest.
  const trimmed = await db<{ project_id: string }>(
    `update allocations a set qty = a.qty_deducted
       from project_components c, projects p
      where a.component_id = c.id and c.project_id = p.id
        and a.fabric_id = $1 and p.user_id = $2 and p.status <> 'finished'
        and a.qty > a.qty_deducted
      returning c.project_id`,
    [id, userId],
  )
  const deleted = await db('delete from fabrics where id = $1 and user_id = $2 returning id', [id, userId])
  if (deleted.length === 0) throw new HttpError(404, 'That fabric wasn’t found.')
  const projectIds = [...new Set([...freed, ...trimmed].map((r) => r.project_id))]
  if (projectIds.length > 0) {
    await db('update projects set updated_at = now() where id = any($1::uuid[]) and user_id = $2', [projectIds, userId])
  }
}
