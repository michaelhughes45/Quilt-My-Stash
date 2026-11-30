import { describe, expect, it } from 'vitest'
import { PAGE_PHOTOS, photoFor } from './pagePhotos'

describe('photoFor', () => {
  it.each([
    ['/stash', PAGE_PHOTOS.triangles],
    ['/stash/', PAGE_PHOTOS.triangles],
    ['/stash/new', PAGE_PHOTOS.triangles],
    ['/stash/0b6c4e2a-1d7f-4a8e-9a43-3c1e2f5d6a7b', PAGE_PHOTOS.triangles],
    ['/shopping', PAGE_PHOTOS.triangles],
    ['/projects', PAGE_PHOTOS.flowers],
    ['/projects/new', PAGE_PHOTOS.flowers],
    ['/projects/0b6c4e2a-1d7f-4a8e-9a43-3c1e2f5d6a7b', PAGE_PHOTOS.flowers],
    ['/', PAGE_PHOTOS.flowers],
    ['/signin', PAGE_PHOTOS.flowers],
    ['/signup', PAGE_PHOTOS.flowers],
    ['/check-email', PAGE_PHOTOS.flowers],
    ['/forgot-password', PAGE_PHOTOS.flowers],
    ['/reset-password', PAGE_PHOTOS.flowers],
    ['/no-such-page', PAGE_PHOTOS.flowers],
  ])('%s → %s', (path, photo) => {
    expect(photoFor(path)).toBe(photo)
  })

  it('only matches whole path segments', () => {
    expect(photoFor('/stashed')).toBe(PAGE_PHOTOS.flowers)
    expect(photoFor('/shopping-list')).toBe(PAGE_PHOTOS.flowers)
  })
})
