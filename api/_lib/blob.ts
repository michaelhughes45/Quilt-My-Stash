import { BlobNotFoundError, del, get, head, list, type GetBlobResult, type HeadBlobResult } from '@vercel/blob'
import { getEnv } from './env.js'

// Every call to the photo store goes through here (mocked in tests). The store is private: only the
// server can read or delete its files. The SDK signs in with Vercel's short-lived OIDC token
// (VERCEL_OIDC_TOKEN locally, the request's own token on Vercel) for the store named here.

/** Which store to use, or an error naming the missing variable. */
export function blobStore(): { storeId: string } {
  const storeId = getEnv().BLOB_STORE_ID
  if (!storeId) throw new Error('BLOB_STORE_ID is not set, so photos are switched off')
  return { storeId }
}

/** A stored file's details, or null when there's no such file. */
export async function blobInfo(pathname: string): Promise<HeadBlobResult | null> {
  try {
    return await head(pathname, blobStore())
  } catch (err) {
    if (err instanceof BlobNotFoundError) return null
    throw err
  }
}

/** Reads a file (or 304 when the browser's copy is current). Null when it's gone. */
export function readBlob(pathname: string, ifNoneMatch: string | undefined): Promise<GetBlobResult | null> {
  return get(pathname, { access: 'private', ...blobStore(), ifNoneMatch })
}

/** Deletes files. Deleting one that's already gone is fine. */
export async function deleteBlobs(pathnames: string[]): Promise<void> {
  if (pathnames.length === 0) return
  await del(pathnames, blobStore())
}

/**
 * Every file whose name starts with `prefix`, including uploads that were never saved. With no
 * store set up there can't be any files, so this is empty rather than an error.
 */
export async function listBlobPaths(prefix: string): Promise<string[]> {
  if (!getEnv().BLOB_STORE_ID) return []
  const paths: string[] = []
  let cursor: string | undefined
  do {
    const page = await list({ prefix, cursor, ...blobStore() })
    paths.push(...page.blobs.map((b) => b.pathname))
    cursor = page.hasMore ? page.cursor : undefined
  } while (cursor)
  return paths
}
