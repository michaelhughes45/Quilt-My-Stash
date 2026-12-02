import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { PHOTO_MAX_BYTES, PHOTO_TYPE, photoUploadPath } from '../src/lib/photos.js'
import { requireUser } from './_lib/auth.js'
import { blobToken } from './_lib/blob.js'
import { query } from './_lib/db.js'
import { HttpError, idParam, methods, readJson } from './_lib/http.js'
import { checkPhotoRoom } from './_lib/imageQueries.js'

/** An upload must start within this long of asking. */
const TOKEN_LIFETIME_MS = 5 * 60 * 1000

/** `upload()`'s `clientPayload`: `{"projectId":"…"}`. Anything else is a 404, like a bad id. */
function projectIdFrom(clientPayload: string | null): string {
  try {
    const payload: unknown = JSON.parse(clientPayload ?? '')
    const value = typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>).projectId : undefined
    return idParam.parse(value)
  } catch {
    throw new HttpError(404, 'Not found.')
  }
}

/**
 * /api/upload: POST from `upload()` in `@vercel/blob/client`, asking for a short-lived token to
 * send one photo straight to the private store. Only for her own project, with room under the
 * photo limits, as a JPEG of at most 2 MB, at `projects/<projectId>/photo-<random>.jpg`. The photo
 * is saved to the project afterwards with POST /api/images. Answers `{ type, clientToken }`, the
 * shape `upload()` expects.
 */
export default methods({
  async POST(req) {
    const user = await requireUser(req)
    const body = (await readJson(req)) as HandleUploadBody
    // Only token requests: there's no upload-finished callback (it can't reach a computer at home,
    // and the browser saves the photo itself).
    if (body?.type !== 'blob.generate-client-token' || typeof body.payload !== 'object' || body.payload === null) {
      throw new HttpError(400, 'That request was refused.')
    }

    const result = await handleUpload({
      body,
      request: req,
      token: blobToken(),
      async onBeforeGenerateToken(pathname, clientPayload, multipart) {
        const projectId = projectIdFrom(clientPayload)
        if (multipart || pathname !== photoUploadPath(projectId)) throw new HttpError(400, 'That request was refused.')
        await checkPhotoRoom(query, user.id, projectId)
        return {
          allowedContentTypes: [PHOTO_TYPE],
          maximumSizeInBytes: PHOTO_MAX_BYTES,
          addRandomSuffix: true,
          allowOverwrite: false,
          validUntil: Date.now() + TOKEN_LIFETIME_MS,
        }
      },
    })
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
  },
})
