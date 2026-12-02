/**
 * Project photos, shared by the browser and `api/`. The browser always resizes a photo to a JPEG
 * before it uploads it (`imageResize.ts`), so JPEG is the only type the store accepts.
 */

export const PHOTO_TYPE = 'image/jpeg'

/** The most one upload may be. A resized photo is usually about 300 KB. */
export const PHOTO_MAX_BYTES = 2 * 1024 * 1024

/** The longest caption. */
export const CAPTION_MAX = 200

/**
 * Where the browser asks to upload a project's photo. Blob adds a random suffix
 * (`photo-AbC123.jpg`), so two uploads never share a name and the name can't be guessed.
 */
export function photoUploadPath(projectId: string): string {
  return `projects/${projectId}/photo.jpg`
}

/** Every file of a project starts with this (used to delete them all with the project). */
export function projectPhotoPrefix(projectId: string): string {
  return `projects/${projectId}/`
}

/**
 * True when `pathname` is a stored photo of this project: `projects/<id>/photo-<random>.jpg`. The
 * random part may hold letters, digits, `-` and `_`, never a `/` or `.` (so it can't climb out).
 */
export function isProjectPhotoPath(pathname: string, projectId: string): boolean {
  const prefix = projectPhotoPrefix(projectId)
  if (!pathname.startsWith(prefix)) return false
  return /^photo(-[A-Za-z0-9_-]{1,64})?\.jpg$/.test(pathname.slice(prefix.length))
}

/**
 * Where the browser loads a photo from. The store is private, so photos come through
 * `/api/images`, which checks she's signed in and that the photo is hers.
 */
export function photoSrc(imageId: string): string {
  return `/api/images?id=${encodeURIComponent(imageId)}`
}

/** A photo's alt text: its caption, or "Photo of Sunrise Lap Quilt". */
export function photoAlt(caption: string | null, projectName: string): string {
  return caption?.trim() || `Photo of ${projectName}`
}
