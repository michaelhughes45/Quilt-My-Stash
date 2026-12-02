import { BlobNotFoundError, del, get, head, list, type GetBlobResult, type HeadBlobResult } from '@vercel/blob'
import { getEnv } from './env.js'

// Every call to the photo store goes through here (mocked in tests). The store is private: only
// these functions, holding BLOB_READ_WRITE_TOKEN, can read or delete its files.

/** The store's read-write token, or an error naming the missing variable (never its value). */
export function blobToken(): string {
  const token = getEnv().BLOB_READ_WRITE_TOKEN
  if (!token) throw new Error('BLOB_READ_WRITE_TOKEN is not set, so photos are switched off')
  return token
}

/** A stored file's details, or null when there's no such file. */
export async function blobInfo(pathname: string): Promise<HeadBlobResult | null> {
  try {
    return await head(pathname, { token: blobToken() })
  } catch (err) {
    if (err instanceof BlobNotFoundError) return null
    throw err
  }
}

/** Reads a file (or 304 when the browser's copy is current). Null when it's gone. */
export function readBlob(pathname: string, ifNoneMatch: string | undefined): Promise<GetBlobResult | null> {
  return get(pathname, { access: 'private', token: blobToken(), ifNoneMatch })
}

/** Deletes files. Deleting one that's already gone is fine. */
export async function deleteBlobs(pathnames: string[]): Promise<void> {
  if (pathnames.length === 0) return
  await del(pathnames, { token: blobToken() })
}

/**
 * Every file whose name starts with `prefix`, including uploads that were never saved. With no
 * store set up there can't be any files, so this is empty rather than an error.
 */
export async function listBlobPaths(prefix: string): Promise<string[]> {
  if (!getEnv().BLOB_READ_WRITE_TOKEN) return []
  const paths: string[] = []
  let cursor: string | undefined
  do {
    const page = await list({ prefix, cursor, token: blobToken() })
    paths.push(...page.blobs.map((b) => b.pathname))
    cursor = page.hasMore ? page.cursor : undefined
  } while (cursor)
  return paths
}
