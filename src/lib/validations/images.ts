import { z } from 'zod'
import { CAPTION_MAX } from '../photos.js'
import { optionalText } from './common.js'

/**
 * POST /api/images: save a photo she has just uploaded. `projectId` is read separately (bad → 404).
 * `makeMain`: the hero's "Add photo" / "Change photo" and the finished photo make it the main
 * photo; the first photo on a project becomes the main one anyway.
 */
export const imageSaveSchema = z.object({
  pathname: z.string().min(1).max(300),
  isCompletedPhoto: z.boolean().default(false),
  makeMain: z.boolean().default(false),
})

/** PUT /api/images?id=: the caption (blank → no caption). */
export const captionSchema = z.object({
  caption: optionalText(CAPTION_MAX, `Please keep a caption to ${CAPTION_MAX} characters or fewer.`),
})

export type ImageSaveInput = z.output<typeof imageSaveSchema>
