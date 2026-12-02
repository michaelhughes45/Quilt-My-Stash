import { isProjectPhotoPath, PHOTO_MAX_BYTES, PHOTO_TYPE } from '../src/lib/photos.js'
import { captionSchema, imageSaveSchema } from '../src/lib/validations/images.js'
import { requireUser } from './_lib/auth.js'
import { blobInfo, deleteBlobs, readBlob } from './_lib/blob.js'
import { query, transaction } from './_lib/db.js'
import { HttpError, json, methods, parse, readJson, requireBodyId, requireId } from './_lib/http.js'
import { createImage, deleteImage, findImage, setMainImage, updateCaption } from './_lib/imageQueries.js'
import { requireOwnProject } from './_lib/projectQueries.js'

const NOT_UPLOADED = 'That photo didn’t finish uploading. Please try again.'

/** A week in the browser's own cache (never a shared cache), then checked again by ETag. */
const PHOTO_CACHE = 'private, max-age=604800'

/**
 * /api/images: project photos. The store is private, so the browser loads each photo through here.
 * GET ?id= → the photo itself (JPEG) · POST `{ projectId, pathname, isCompletedPhoto, makeMain }`
 * → save a photo just uploaded (201) · PUT ?id= `{ caption }` · PUT ?id=&action=main → make it
 * the main photo · DELETE ?id= → delete the file, then the row. Writes return the whole project.
 */
export default methods({
  async GET(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    const { pathname } = await findImage(query, user.id, id)
    const file = await readBlob(pathname, req.headers.get('if-none-match') ?? undefined)
    if (!file) throw new HttpError(404, 'That photo wasn’t found.')
    const headers = new Headers({ ETag: file.blob.etag, 'Cache-Control': PHOTO_CACHE })
    if (file.statusCode === 304) return new Response(null, { status: 304, headers })
    // Always sent as a JPEG and never sniffed, whatever the file holds.
    headers.set('Content-Type', PHOTO_TYPE)
    headers.set('X-Content-Type-Options', 'nosniff')
    headers.set('Content-Disposition', 'inline')
    return new Response(file.stream, { status: 200, headers })
  },

  async POST(req) {
    const user = await requireUser(req)
    const body = await readJson(req)
    const projectId = requireBodyId(body, 'projectId')
    const input = parse(imageSaveSchema, body)
    if (!isProjectPhotoPath(input.pathname, projectId)) throw new HttpError(400, NOT_UPLOADED)
    // Hers first, so the store is never asked about another person's files.
    await requireOwnProject(query, user.id, projectId)
    // The file must really be in our store, a JPEG and no bigger than an upload may be.
    const info = await blobInfo(input.pathname)
    if (!info || info.contentType !== PHOTO_TYPE || info.size > PHOTO_MAX_BYTES) throw new HttpError(400, NOT_UPLOADED)
    const detail = await transaction((db) =>
      createImage(db, user.id, {
        projectId,
        url: info.url,
        pathname: info.pathname,
        isCompletedPhoto: input.isCompletedPhoto,
        makeMain: input.makeMain,
      }),
    )
    return json(201, { data: detail })
  },

  async PUT(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    const action = new URL(req.url).searchParams.get('action')
    if (action === 'main') return json(200, { data: await transaction((db) => setMainImage(db, user.id, id)) })
    if (action !== null) throw new HttpError(404, 'Not found.')
    const { caption } = parse(captionSchema, await readJson(req))
    return json(200, { data: await transaction((db) => updateCaption(db, user.id, id, caption)) })
  },

  async DELETE(req) {
    const user = await requireUser(req)
    const id = requireId(req)
    const { pathname } = await findImage(query, user.id, id)
    // The file goes first: if that fails, the photo stays and she can try again.
    try {
      await deleteBlobs([pathname])
    } catch (err) {
      console.error('Deleting a photo file failed', err)
      throw new HttpError(502, 'We couldn’t delete that photo just now. Please try again.')
    }
    return json(200, { data: await transaction((db) => deleteImage(db, user.id, id)) })
  },
})
