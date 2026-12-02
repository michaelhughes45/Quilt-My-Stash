import { issueSignedToken } from '@vercel/blob'
import { handleUploadPresigned, type HandleUploadPresignedBody } from '@vercel/blob/client'
import { PHOTO_MAX_BYTES, PHOTO_TYPE, photoUploadPath } from '../src/lib/photos.js'
import { requireUser } from './_lib/auth.js'
import { blobStore } from './_lib/blob.js'
import { query } from './_lib/db.js'
import { getEnv } from './_lib/env.js'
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
 * /api/upload: POST from `uploadPresigned()` in `@vercel/blob/client`, asking for a short-lived
 * presigned URL to send one photo straight to the private store. Only for her own project, with
 * room under the photo limits, as a JPEG of at most 2 MB, at `projects/<projectId>/photo-<random>.jpg`.
 * The photo is saved to the project afterwards with POST /api/images. Answers
 * `{ type, presignedUrlPayload }`, the shape `uploadPresigned()` expects.
 */
export default methods({
  async POST(req) {
    const user = await requireUser(req)
    const body = (await readJson(req)) as HandleUploadPresignedBody
    // Only presigned-URL requests: there's no upload-finished callback (it can't reach a computer at
    // home, and the browser saves the photo itself).
    if (body?.type !== 'blob.generate-presigned-url' || typeof body.payload !== 'object' || body.payload === null) {
      throw new HttpError(400, 'That request was refused.')
    }
    const store = blobStore()

    const result = await handleUploadPresigned({
      body,
      request: req,
      webhookPublicKey: getEnv().BLOB_WEBHOOK_PUBLIC_KEY,
      async getSignedToken(pathname, clientPayload, multipart) {
        const projectId = projectIdFrom(clientPayload)
        if (multipart || pathname !== photoUploadPath(projectId)) throw new HttpError(400, 'That request was refused.')
        await checkPhotoRoom(query, user.id, projectId)
        const limits = {
          allowedContentTypes: [PHOTO_TYPE],
          maximumSizeInBytes: PHOTO_MAX_BYTES,
          validUntil: Date.now() + TOKEN_LIFETIME_MS,
        }
        // Signed for this one name and for uploading only; the URL repeats the same limits.
        const token = await issueSignedToken({ ...store, pathname, operations: ['put'], ...limits })
        return { token, urlOptions: { ...limits, addRandomSuffix: true, allowOverwrite: false } }
      },
    })
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
  },
})
