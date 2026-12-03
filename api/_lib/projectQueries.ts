import { isWholeNumber, MAX_QTY } from '../../src/lib/fractions.js'
import { LIMITS, limitMessage } from '../../src/lib/limits.js'
import { planFinish, type FinishFabric, type OtherAllocation } from '../../src/lib/finish.js'
import { applyProjectEdit, applyStatusChange, finishedBeforeStarted, type ProjectDates } from '../../src/lib/projectDates.js'
import { componentRule, COMPONENTS, isRepeatable, PROJECT_TYPES, type ComponentKey, type ProjectType } from '../../src/lib/projectTypes.js'
import type { ComponentInput, ComponentUpdate, ProjectCreateInput, ProjectUpdateInput } from '../../src/lib/validations/projects.js'
import type { FinishResult, Project, ProjectDetail, ProjectStatus } from '../../src/types/projects.js'
import { isForeignKeyViolation, isUniqueViolation, type Db } from './db.js'
import { listFabricsByIds } from './fabricQueries.js'
import { HttpError } from './http.js'
import { toImage, toProject, toQty, type ImageRow, type ProjectRow } from './rows.js'

// Every query is scoped by the session's user id, never one from the request. Items and
// fabric assignments are owned through their project: each lookup joins projects and checks user_id.

const PROJECT_NOT_FOUND = 'That project wasn’t found.'
const ITEM_NOT_FOUND = 'That item wasn’t found.'
const FINISHED =
  'This project is finished, so its items and fabric can’t be changed. Move it back to in progress first.'

/**
 * Cap on a card's note words. Notes can reach 200 × 5,000 letters per project; the list (and the
 * offline copy on her phone) only needs each word once for the search.
 */
const NOTE_WORDS_MAX = 4000

/** A project with its items and their fabric assignments as nested JSON: every card in one query. */
const SELECT_PROJECT = `
  select p.id, p.name, p.type, p.status, p.finished_size, p.block_size,
         p.date_started::text as date_started, p.date_finished::text as date_finished,
         p.created_at, p.updated_at, p.main_image_id,
         coalesce(
           (select json_agg(json_build_object(
                     'id', c.id, 'component', c.component, 'label', c.label, 'required', c.required,
                     'unit', c.unit, 'qty_needed', c.qty_needed, 'sort_order', c.sort_order,
                     'allocations', coalesce(
                       (select json_agg(json_build_object(
                                 'id', a.id, 'fabric_id', a.fabric_id, 'qty', a.qty,
                                 'qty_deducted', a.qty_deducted, 'fabric_snapshot', a.fabric_snapshot)
                               order by a.created_at, a.id)
                          from allocations a
                         where a.component_id = c.id),
                       '[]'::json))
                   order by c.sort_order, c.id)
              from project_components c
             where c.project_id = p.id),
           '[]'::json) as components,
         coalesce(
           (select left(string_agg(distinct w, ' '), ${NOTE_WORDS_MAX})
              from project_notes n,
                   regexp_split_to_table(lower(n.body), '\\s+') as w
             where n.project_id = p.id and w <> ''),
           '') as note_text
    from projects p
   where p.user_id = $1`

const LIST_PROJECTS = `${SELECT_PROJECT}
   order by p.updated_at desc, p.created_at desc`

const ONE_PROJECT = `${SELECT_PROJECT}
     and p.id = $2`

/** Every project of hers, most recently changed first. */
export async function listProjects(db: Db, userId: string): Promise<Project[]> {
  const rows = await db<ProjectRow>(LIST_PROJECTS, [userId])
  return rows.map(toProject)
}

/** One project with the fabrics set aside for it, or a 404 when it doesn't exist or isn't hers. */
export async function getProject(db: Db, userId: string, id: string): Promise<ProjectDetail> {
  const [row] = await db<ProjectRow>(ONE_PROJECT, [userId, id])
  if (!row) throw new HttpError(404, PROJECT_NOT_FOUND)
  const project = toProject(row)
  const fabricIds = project.components.flatMap((c) => c.allocations.flatMap((a) => (a.fabricId ? [a.fabricId] : [])))
  const fabrics = await listFabricsByIds(db, userId, [...new Set(fabricIds)])
  const images = await db<ImageRow>(
    `select id, caption, is_completed_photo, created_at
       from project_images
      where project_id = $1
      order by created_at, id`,
    [id],
  )
  return { ...project, fabrics, images: images.map(toImage) }
}

async function insertComponents(db: Db, projectId: string, type: ProjectType, components: ComponentInput[], firstSort: number) {
  if (components.length === 0) return
  await db(
    `insert into project_components (project_id, component, label, required, unit, qty_needed, sort_order)
     select $1, x.component, x.label, x.required, x.unit, x.qty_needed, x.sort_order
       from unnest($2::text[], $3::text[], $4::boolean[], $5::text[], $6::numeric[], $7::int[])
         as x(component, label, required, unit, qty_needed, sort_order)`,
    [
      projectId,
      components.map((c) => c.component),
      components.map((c) => c.label),
      components.map((c) => componentRule(type, c.component) === 'required'),
      components.map((c) => c.unit),
      components.map((c) => c.qtyNeeded),
      components.map((_, i) => firstSort + i),
    ],
  )
}

/** A new planned project and its items. Call inside a transaction. */
export async function createProject(db: Db, userId: string, input: ProjectCreateInput): Promise<ProjectDetail> {
  const [{ n }] = await db<{ n: number }>('select count(*)::int as n from projects where user_id = $1', [userId])
  if (Number(n) >= LIMITS.projects) throw new HttpError(400, limitMessage(LIMITS.projects, 'projects'))
  const [{ id }] = await db<{ id: string }>(
    `insert into projects (user_id, name, type, finished_size, block_size)
     values ($1, $2, $3, $4, $5)
     returning id`,
    [userId, input.name, input.type, input.finishedSize, input.blockSize],
  )
  await insertComponents(db, id, input.type, input.components, 0)
  return getProject(db, userId, id)
}

/**
 * Info, status and dates. The status change sets the automatic dates (`today` from the browser),
 * then her typed dates go on top. Finishing isn't done here: it takes fabric out of the stash
 * (Finish project). Call inside a transaction.
 */
export async function updateProject(db: Db, userId: string, id: string, input: ProjectUpdateInput): Promise<ProjectDetail> {
  const [current] = await db<{ status: ProjectStatus; date_started: string | null; date_finished: string | null }>(
    `select status, date_started::text as date_started, date_finished::text as date_finished
       from projects where id = $1 and user_id = $2 for update`,
    [id, userId],
  )
  if (!current) throw new HttpError(404, PROJECT_NOT_FOUND)
  if (input.status === 'finished' && current.status !== 'finished') {
    throw new HttpError(400, 'Please check the highlighted fields.', {
      status: ['Use “Finish project” to finish it. That also takes the fabric out of your stash.'],
    })
  }
  const before: ProjectDates = { status: current.status, dateStarted: current.date_started, dateFinished: current.date_finished }
  const next = applyProjectEdit(before, input.status, input, input.today)
  if (finishedBeforeStarted(next)) {
    throw new HttpError(400, 'Please check the highlighted fields.', {
      dateFinished: ['The finish date can’t be before the start date.'],
    })
  }
  await db(
    `update projects
        set name = $3, type = $4, finished_size = $5, block_size = $6, status = $7,
            date_started = $8, date_finished = $9, updated_at = now()
      where id = $1 and user_id = $2`,
    [id, userId, input.name, input.type, input.finishedSize, input.blockSize, next.status, next.dateStarted, next.dateFinished],
  )
  return getProject(db, userId, id)
}

/** 404 unless the project exists and is hers. */
export async function requireOwnProject(db: Db, userId: string, id: string): Promise<void> {
  const [row] = await db('select id from projects where id = $1 and user_id = $2', [id, userId])
  if (!row) throw new HttpError(404, PROJECT_NOT_FOUND)
}

/**
 * Deletes a project; its items, fabric assignments, notes and photo rows go with it (so its
 * spoken-for fabric is free again). Its photo files are deleted first, in `api/projects.ts`.
 */
export async function deleteProject(db: Db, userId: string, id: string): Promise<void> {
  const deleted = await db('delete from projects where id = $1 and user_id = $2 returning id', [id, userId])
  if (deleted.length === 0) throw new HttpError(404, PROJECT_NOT_FOUND)
}

function touch(db: Db, projectId: string) {
  return db('update projects set updated_at = now() where id = $1', [projectId])
}

/** Her project, locked for this transaction so items are added one at a time. 404 when it isn't hers. */
async function lockProject(db: Db, userId: string, projectId: string) {
  const [project] = await db<{ type: ProjectType; status: ProjectStatus }>(
    'select type, status from projects where id = $1 and user_id = $2 for update',
    [projectId, userId],
  )
  if (!project) throw new HttpError(404, PROJECT_NOT_FOUND)
  return project
}

/** An item of one of her projects, with its project (locked). 404 when it isn't hers. */
async function lockComponent(db: Db, userId: string, componentId: string) {
  const [row] = await db<{ project_id: string; status: ProjectStatus; component: ComponentKey }>(
    `select c.project_id, p.status, c.component
       from project_components c
       join projects p on p.id = c.project_id
      where c.id = $1 and p.user_id = $2
        for update of p`,
    [componentId, userId],
  )
  if (!row) throw new HttpError(404, ITEM_NOT_FOUND)
  return row
}

function refuseFinished(status: ProjectStatus) {
  if (status === 'finished') throw new HttpError(409, FINISHED)
}

const itemError = (message: string) => new HttpError(400, 'Please check the highlighted fields.', { component: [message] })

/** "+ Add item": one item the project's type allows, at the end. Call inside a transaction. */
export async function addComponent(db: Db, userId: string, projectId: string, input: ComponentInput): Promise<ProjectDetail> {
  const project = await lockProject(db, userId, projectId)
  refuseFinished(project.status)
  const name = COMPONENTS[input.component].label.toLowerCase()
  if (!componentRule(project.type, input.component)) {
    throw itemError(`A ${PROJECT_TYPES[project.type].label.toLowerCase()} doesn’t have ${name}.`)
  }
  const [{ n, has_it, next_sort }] = await db<{ n: number; has_it: boolean; next_sort: number }>(
    `select count(*)::int as n, coalesce(bool_or(component = $2), false) as has_it,
            coalesce(max(sort_order) + 1, 0)::int as next_sort
       from project_components where project_id = $1`,
    [projectId, input.component],
  )
  if (Number(n) >= LIMITS.componentsPerProject) {
    throw new HttpError(400, limitMessage(LIMITS.componentsPerProject, 'items in a project'))
  }
  if (has_it && !isRepeatable(input.component)) throw itemError(`This project already has ${name}.`)
  try {
    await insertComponents(db, projectId, project.type, [input], Number(next_sort))
  } catch (err) {
    if (isUniqueViolation(err)) throw itemError(`This project already has ${name}.`)
    throw err
  }
  await touch(db, projectId)
  return getProject(db, userId, projectId)
}

/** Changes an item's amount, unit, or an "other" item's name. Call inside a transaction. */
export async function updateComponent(db: Db, userId: string, id: string, input: ComponentUpdate): Promise<ProjectDetail> {
  const item = await lockComponent(db, userId, id)
  refuseFinished(item.status)
  await db('update project_components set label = $2, unit = $3, qty_needed = $4 where id = $1', [
    id,
    item.component === 'other' ? input.label : null,
    input.unit,
    input.qtyNeeded,
  ])
  await touch(db, item.project_id)
  return getProject(db, userId, item.project_id)
}

/** Removes an item; fabric set aside for it is free again. Call inside a transaction. */
export async function deleteComponent(db: Db, userId: string, id: string): Promise<ProjectDetail> {
  const item = await lockComponent(db, userId, id)
  refuseFinished(item.status)
  await db('delete from project_components where id = $1', [id])
  await touch(db, item.project_id)
  return getProject(db, userId, item.project_id)
}

/** Precuts are whole packs, so only whole packs can be set aside (Finish takes them out of the stash). */
function checkWholePacks(kind: string, qty: number) {
  if (kind === 'precut' && !isWholeNumber(qty)) {
    throw new HttpError(400, 'Please check the highlighted fields.', { qty: ['Precuts are set aside in whole packs, like 1 or 2.'] })
  }
}

const tooMuch = () =>
  new HttpError(400, 'Please check the highlighted fields.', { qty: ['That’s more than can be set aside for one item.'] })

/**
 * Sets fabric aside for an item. Both must be hers. Setting aside more than she has is allowed
 * (the fabric shows as short). The same fabric again adds to the amount already set aside.
 * Call inside a transaction.
 */
export async function addAllocation(db: Db, userId: string, componentId: string, fabricId: string, qty: number): Promise<ProjectDetail> {
  const item = await lockComponent(db, userId, componentId)
  refuseFinished(item.status)
  const [fabric] = await db<{ kind: string }>('select kind from fabrics where id = $1 and user_id = $2', [fabricId, userId])
  if (!fabric) throw new HttpError(404, 'That fabric wasn’t found.')
  checkWholePacks(fabric.kind, qty)
  let saved
  try {
    saved = await db(
      `insert into allocations (component_id, fabric_id, qty)
       values ($1, $2, $3)
       on conflict (component_id, fabric_id) do update
         set qty = allocations.qty + excluded.qty
         where allocations.qty + excluded.qty <= $4
       returning id`,
      [componentId, fabricId, qty, MAX_QTY],
    )
  } catch (err) {
    // The fabric was deleted a moment ago, by another request.
    if (isForeignKeyViolation(err)) throw new HttpError(404, 'That fabric wasn’t found.')
    throw err
  }
  if (saved.length === 0) throw tooMuch()
  await touch(db, item.project_id)
  return getProject(db, userId, item.project_id)
}

/** A fabric assignment on one of her projects, with its project (locked). 404 when it isn't hers. */
async function lockAllocation(db: Db, userId: string, id: string) {
  const [row] = await db<{ project_id: string; status: ProjectStatus; kind: string | null }>(
    `select c.project_id, p.status, f.kind
       from allocations a
       join project_components c on c.id = a.component_id
       join projects p on p.id = c.project_id
       left join fabrics f on f.id = a.fabric_id
      where a.id = $1 and p.user_id = $2
        for update of p`,
    [id, userId],
  )
  if (!row) throw new HttpError(404, 'That fabric assignment wasn’t found.')
  return row
}

/** A new amount set aside. Call inside a transaction. */
export async function updateAllocation(db: Db, userId: string, id: string, qty: number): Promise<ProjectDetail> {
  const row = await lockAllocation(db, userId, id)
  refuseFinished(row.status)
  if (row.kind) checkWholePacks(row.kind, qty)
  await db('update allocations set qty = $2 where id = $1', [id, qty])
  await touch(db, row.project_id)
  return getProject(db, userId, row.project_id)
}

/** Puts the fabric back in the stash (the item goes back to Still needed). Call inside a transaction. */
export async function deleteAllocation(db: Db, userId: string, id: string): Promise<ProjectDetail> {
  const row = await lockAllocation(db, userId, id)
  refuseFinished(row.status)
  await db('delete from allocations where id = $1', [id])
  await touch(db, row.project_id)
  return getProject(db, userId, row.project_id)
}

interface FabricLockRow {
  id: string
  kind: FinishFabric['kind']
  precut_type: string | null
  name: string | null
  fabric_type: string | null
  collection: string | null
  maker: string | null
  qty: string | number
}

/** Her fabrics used by the project, locked (in id order) so nothing else changes them until Finish is done. */
async function lockFabrics(db: Db, userId: string, ids: string[]): Promise<FinishFabric[]> {
  if (ids.length === 0) return []
  const rows = await db<FabricLockRow>(
    `select id, kind, precut_type, name, fabric_type, collection, maker, qty
       from fabrics where user_id = $1 and id = any($2::uuid[])
      order by id
        for update`,
    [userId, ids],
  )
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    precutType: r.precut_type,
    name: r.name,
    fabricType: r.fabric_type,
    collection: r.collection,
    maker: r.maker,
    qty: toQty(r.qty),
  }))
}

interface OtherAllocationRow {
  id: string
  fabric_id: string
  project_id: string
  project_name: string
  component: ComponentKey
  label: string | null
}

/** Fabric set aside, and not yet taken out, on her other unfinished projects (including what was added onto a row an earlier finish took from). */
async function otherAllocations(db: Db, userId: string, projectId: string, fabricIds: string[]): Promise<OtherAllocation[]> {
  if (fabricIds.length === 0) return []
  const rows = await db<OtherAllocationRow>(
    `select a.id, a.fabric_id, p.id as project_id, p.name as project_name, c.component, c.label
       from allocations a
       join project_components c on c.id = a.component_id
       join projects p on p.id = c.project_id
      where a.fabric_id = any($1::uuid[]) and p.user_id = $2 and p.id <> $3
        and p.status <> 'finished' and a.qty > coalesce(a.qty_deducted, 0)
      order by p.name, c.sort_order, a.created_at, a.id`,
    [fabricIds, userId, projectId],
  )
  return rows.map((r) => ({
    id: r.id,
    fabricId: r.fabric_id,
    projectId: r.project_id,
    projectName: r.project_name,
    component: r.component,
    label: r.label,
  }))
}

/** Saves the plan: amounts taken and names on the allocations, new fabric amounts, and the deletes. */
async function applyFinishPlan(db: Db, userId: string, plan: ReturnType<typeof planFinish>) {
  if (plan.steps.length > 0) {
    await db(
      `update allocations a set qty_deducted = x.qty, fabric_snapshot = x.snapshot
         from unnest($1::uuid[], $2::numeric[], $3::text[]) as x(id, qty, snapshot)
        where a.id = x.id`,
      [plan.steps.map((s) => s.allocationId), plan.steps.map((s) => s.qtyDeducted), plan.steps.map((s) => s.snapshot)],
    )
  }
  if (plan.fabricUpdates.length > 0) {
    await db(
      `update fabrics f set qty = x.qty, updated_at = now()
         from unnest($1::uuid[], $2::numeric[]) as x(id, qty)
        where f.id = x.id and f.user_id = $3`,
      [plan.fabricUpdates.map((f) => f.id), plan.fabricUpdates.map((f) => f.qty), userId],
    )
  }
  if (plan.removeAllocations.length > 0) {
    const ids = plan.removeAllocations.map((a) => a.id)
    await db('delete from allocations where id = any($1::uuid[]) and qty_deducted is null', [ids])
    // Partly deducted (moved back to in progress, then more set aside): keep what was used, drop the rest.
    await db('update allocations set qty = qty_deducted where id = any($1::uuid[]) and qty_deducted is not null', [ids])
  }
  if (plan.deleteFabricIds.length > 0) {
    // allocations.fabric_id is ON DELETE SET NULL: the finished project keeps its rows and their names.
    await db('delete from fabrics where id = any($1::uuid[]) and user_id = $2', [plan.deleteFabricIds, userId])
  }
  if (plan.touchProjectIds.length > 0) {
    await db('update projects set updated_at = now() where id = any($1::uuid[]) and user_id = $2', [plan.touchProjectIds, userId])
  }
}

/**
 * Finish project (PLAN.md "Spoken-for vs. stash deduction"): takes the fabric set aside out of the
 * stash (`planFinish`), saves what was taken and the fabric's name on each allocation, deletes
 * used-up fabrics and their allocations on other unfinished projects, and marks it finished
 * `today`. Refuses an already finished project (409), so a double tap can't take fabric out twice.
 * Call inside a transaction: any failure undoes all of it.
 */
export async function finishProject(db: Db, userId: string, id: string, today: string): Promise<FinishResult> {
  const [current] = await db<{ status: ProjectStatus; date_started: string | null; date_finished: string | null }>(
    `select status, date_started::text as date_started, date_finished::text as date_finished
       from projects where id = $1 and user_id = $2 for update`,
    [id, userId],
  )
  if (!current) throw new HttpError(404, PROJECT_NOT_FOUND)
  if (current.status === 'finished') throw new HttpError(409, 'This project is already finished.')

  const [row] = await db<ProjectRow>(ONE_PROJECT, [userId, id])
  if (!row) throw new HttpError(404, PROJECT_NOT_FOUND)
  const project = toProject(row)
  const fabricIds = project.components.flatMap((c) => c.allocations.flatMap((a) => (a.fabricId ? [a.fabricId] : [])))
  const fabrics = await lockFabrics(db, userId, [...new Set(fabricIds)])
  // Which fabrics get used up decides whose allocations go, so plan once to find them.
  const usedUp = planFinish(project, fabrics, []).deleteFabricIds
  const plan = planFinish(project, fabrics, await otherAllocations(db, userId, id, usedUp))
  await applyFinishPlan(db, userId, plan)

  const dates = applyStatusChange(
    { status: current.status, dateStarted: current.date_started, dateFinished: current.date_finished },
    'finished',
    today,
  )
  await db(
    `update projects set status = 'finished', date_started = $3, date_finished = $4, updated_at = now()
      where id = $1 and user_id = $2`,
    [id, userId, dates.dateStarted, dates.dateFinished],
  )
  return { project: await getProject(db, userId, id), report: plan.report }
}
