import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../lib/api'
import { resizePhoto } from '../lib/imageResize'
import { PHOTO_TYPE, photoUploadPath } from '../lib/photos'
import type { ProjectDetail } from '../types/projects'
import { useProjectAnswer } from './useProjectMutations'

export const UPLOAD_FAILED = "That photo didn't upload. Check your signal and try again."

export interface NewPhoto {
  file: File
  /** From "Add a photo of the finished quilt?" */
  isCompletedPhoto?: boolean
  /** The hero's "Add photo" / "Change photo" and the finished photo. The first photo is the main one anyway. */
  makeMain?: boolean
}

/** Where an upload is: getting the photo ready (resizing), then sending it (0–100). */
export type UploadStage = { step: 'idle' } | { step: 'preparing' } | { step: 'sending'; percent: number }

/**
 * Add a photo: shrink it in the browser (`resizePhoto`, which also strips the location), send it
 * straight to the private store with a presigned URL from /api/upload, then save it to the project with
 * POST /api/images. The answer is the whole project, like the other project changes. Every
 * failure has plain words in `error.message` ("We couldn't read that photo…").
 */
export function usePhotoUpload(projectId: string) {
  const onSuccess = useProjectAnswer()
  const [stage, setStage] = useState<UploadStage>({ step: 'idle' })

  const mutation = useMutation({
    mutationFn: async ({ file, isCompletedPhoto = false, makeMain = false }: NewPhoto) => {
      setStage({ step: 'preparing' })
      const jpeg = await resizePhoto(file)
      setStage({ step: 'sending', percent: 0 })
      let pathname: string
      try {
        // Loaded only when she adds a photo, so it never slows the first page down.
        const { uploadPresigned } = await import('@vercel/blob/client')
        const sent = await uploadPresigned(photoUploadPath(projectId), jpeg, {
          access: 'private',
          handleUploadUrl: '/api/upload',
          clientPayload: JSON.stringify({ projectId }),
          contentType: PHOTO_TYPE,
          onUploadProgress: ({ percentage }) => setStage({ step: 'sending', percent: Math.round(percentage) }),
        })
        pathname = sent.pathname
      } catch (err) {
        console.error('Photo upload failed', err)
        throw new Error(UPLOAD_FAILED)
      }
      return api.post<ProjectDetail>('/api/images', { projectId, pathname, isCompletedPhoto, makeMain })
    },
    onSuccess,
    onSettled: () => setStage({ step: 'idle' }),
  })

  return { ...mutation, stage }
}

export type PhotoChange =
  | { type: 'caption'; imageId: string; caption: string }
  | { type: 'main'; imageId: string }
  | { type: 'delete'; imageId: string }

/** Caption, "Set as main photo" and Delete. Each answers with the whole project. */
export function usePhotoChange() {
  const onSuccess = useProjectAnswer()
  return useMutation({
    mutationFn: (change: PhotoChange): Promise<ProjectDetail> => {
      const path = `/api/images?id=${encodeURIComponent(change.imageId)}`
      if (change.type === 'caption') return api.put(path, { caption: change.caption })
      if (change.type === 'main') return api.put(`${path}&action=main`, {})
      return api.delete(path)
    },
    onSuccess,
  })
}
