import { LIMITS, limitMessage } from '../../src/lib/limits.js'
import type { ProjectDetail } from '../../src/types/projects.js'
import type { Db } from './db.js'
import { isUniqueViolation } from './db.js'
import { HttpError } from './http.js'
import { getProject } from './projectQueries.js'

// Photos are owned through their project: every query joins projects and checks user_id (the
// session's id, never one from the request). The files themselves are handled in `blob.ts`.

const PROJECT_NOT_FOUND = 'That project wasn’t found.'
const PHOTO_NOT_FOUND = 'That photo wasn’t found.'

function touch(db: Db, projectId: string) {
  return db('update projects set updated_at = now() where id = $1', [projectId])
}

/**
 * Throws a plain 400 when the project or her account has no room for another photo. 404 when the
 * project isn't hers. With `lock`, the project row is locked first so two saves at once can't
 * both slip under the limit (call inside a transaction).
 */
export async function checkPhotoRoom(db: Db, userId: string, projectId: string, lock = false): Promise<void> {
  const [project] = await db(
    `select id from projects where id = $1 and user_id = $2${lock ? ' for update' : ''}`,
    [projectId, userId],
  )
  if (!project) throw new HttpError(404, PROJECT_NOT_FOUND)
  const [counts] = await db<{ on_project: number; on_account: number }>(
    `select count(*) filter (where i.project_id = $1)::int as on_project,
            count(*)::int as on_account
       from project_images i
       join projects p on p.id = i.project_id
      where p.user_id = $2`,
    [projectId, userId],
  )
  if (Number(counts.on_project) >= LIMITS.photosPerProject) {
    throw new HttpError(400, `${limitMessage(LIMITS.photosPerProject, 'photos on a project')} Delete one to add another.`)
  }
  if (Number(counts.on_account) >= LIMITS.photosPerAccount) {
    throw new HttpError(400, `${limitMessage(LIMITS.photosPerAccount, 'photos')} Delete one to add another.`)
  }
}

export interface NewImage {
  projectId: string
  url: string
  pathname: string
  isCompletedPhoto: boolean
  makeMain: boolean
}

/**
 * Saves an uploaded photo. It becomes the main photo when asked to, or when the project has none
 * yet. Call inside a transaction.
 */
export async function createImage(db: Db, userId: string, image: NewImage): Promise<ProjectDetail> {
  await checkPhotoRoom(db, userId, image.projectId, true)
  let id: string
  try {
    const [row] = await db<{ id: string }>(
      `insert into project_images (project_id, url, pathname, is_completed_photo)
       values ($1, $2, $3, $4)
       returning id`,
      [image.projectId, image.url, image.pathname, image.isCompletedPhoto],
    )
    id = row.id
  } catch (err) {
    if (isUniqueViolation(err)) throw new HttpError(409, 'That photo is already saved.')
    throw err
  }
  await db(
    `update projects
        set main_image_id = case when $3 or main_image_id is null then $2::uuid else main_image_id end,
            updated_at = now()
      where id = $1`,
    [image.projectId, id, image.makeMain],
  )
  return getProject(db, userId, image.projectId)
}

/** One of her photos (its file and project), or a 404. */
export async function findImage(db: Db, userId: string, id: string): Promise<{ pathname: string; projectId: string }> {
  const [row] = await db<{ pathname: string; project_id: string }>(
    `select i.pathname, i.project_id
       from project_images i
       join projects p on p.id = i.project_id
      where i.id = $1 and p.user_id = $2`,
    [id, userId],
  )
  if (!row) throw new HttpError(404, PHOTO_NOT_FOUND)
  return { pathname: row.pathname, projectId: row.project_id }
}

/** Changes a photo's caption. Call inside a transaction. */
export async function updateCaption(db: Db, userId: string, id: string, caption: string | null): Promise<ProjectDetail> {
  const [row] = await db<{ project_id: string }>(
    `update project_images i set caption = $3
       from projects p
      where i.id = $1 and p.id = i.project_id and p.user_id = $2
      returning i.project_id`,
    [id, userId, caption],
  )
  if (!row) throw new HttpError(404, PHOTO_NOT_FOUND)
  await touch(db, row.project_id)
  return getProject(db, userId, row.project_id)
}

/** Makes a photo its project's main photo. Call inside a transaction. */
export async function setMainImage(db: Db, userId: string, id: string): Promise<ProjectDetail> {
  const [row] = await db<{ id: string }>(
    `update projects p set main_image_id = i.id, updated_at = now()
       from project_images i
      where i.id = $1 and p.id = i.project_id and p.user_id = $2
      returning p.id`,
    [id, userId],
  )
  if (!row) throw new HttpError(404, PHOTO_NOT_FOUND)
  return getProject(db, userId, row.id)
}

/**
 * Deletes a photo's row once its file is gone. If it was the main photo, the project goes back to
 * the patchwork picture (`on delete set null`). Call inside a transaction.
 */
export async function deleteImage(db: Db, userId: string, id: string): Promise<ProjectDetail> {
  const [row] = await db<{ project_id: string }>(
    `delete from project_images i
      using projects p
      where i.id = $1 and p.id = i.project_id and p.user_id = $2
      returning i.project_id`,
    [id, userId],
  )
  if (!row) throw new HttpError(404, PHOTO_NOT_FOUND)
  await touch(db, row.project_id)
  return getProject(db, userId, row.project_id)
}
