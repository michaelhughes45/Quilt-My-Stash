import { PHOTO_MAX_BYTES, PHOTO_TYPE } from './photos'

/** The longest side of a stored photo, in pixels. Plenty for a phone screen, about 300 KB. */
export const PHOTO_MAX_SIDE = 1600
const QUALITY = 0.8
/** Tried once if the first JPEG is still over the upload limit (a very busy photo). */
const SMALLER_QUALITY = 0.6

export const PHOTO_READ_ERROR = "We couldn't read that photo. Try a different one."

/** The photo couldn't be opened or redrawn. There's no fallback to uploading the original. */
export class PhotoReadError extends Error {
  constructor() {
    super(PHOTO_READ_ERROR)
    this.name = 'PhotoReadError'
  }
}

/** The size to draw at: the same shape, the long side at most `max`, never made bigger. */
export function fitWithin(width: number, height: number, max = PHOTO_MAX_SIDE): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) throw new PhotoReadError()
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, PHOTO_TYPE, quality))
}

/**
 * Shrinks a photo from the camera or gallery to a JPEG of at most 1600px on the long side.
 * `imageOrientation: 'from-image'` turns it the right way up from its EXIF data; drawing it on a
 * canvas then leaves every bit of EXIF behind, including where it was taken. Throws
 * `PhotoReadError` when the file isn't a photo the browser can open.
 */
export async function resizePhoto(file: Blob): Promise<Blob> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new PhotoReadError()
  }
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new PhotoReadError()
    // A see-through picture (a PNG) would turn black as a JPEG: give it a white background.
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, width, height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, width, height)
    let jpeg = await toJpeg(canvas, QUALITY)
    if (jpeg && jpeg.size > PHOTO_MAX_BYTES) jpeg = await toJpeg(canvas, SMALLER_QUALITY)
    if (!jpeg || jpeg.type !== PHOTO_TYPE || jpeg.size > PHOTO_MAX_BYTES) throw new PhotoReadError()
    return jpeg
  } finally {
    bitmap.close()
  }
}
