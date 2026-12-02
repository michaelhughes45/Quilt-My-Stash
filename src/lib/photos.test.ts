import { describe, expect, it } from 'vitest'
import { isProjectPhotoPath, photoAlt, photoSrc, photoUploadPath, projectPhotoPrefix } from './photos'

const P1 = '11111111-1111-4111-8111-111111111111'
const P2 = '22222222-2222-4222-8222-222222222222'

describe('photo paths', () => {
  it('uploads go to the project’s own folder', () => {
    expect(photoUploadPath(P1)).toBe(`projects/${P1}/photo.jpg`)
    expect(projectPhotoPrefix(P1)).toBe(`projects/${P1}/`)
  })

  it.each([
    [`projects/${P1}/photo-AbC123xyz.jpg`, true],
    [`projects/${P1}/photo.jpg`, true],
    [`projects/${P1}/photo-Ab_12-Cd.jpg`, true],
    [`projects/${P2}/photo-AbC123.jpg`, false],
    [`projects/${P1}/photo-AbC123.png`, false],
    [`projects/${P1}/sub/photo-AbC.jpg`, false],
    [`projects/${P1}/../${P2}/photo.jpg`, false],
    [`projects/${P1}/photo-a.b.jpg`, false],
    [`avatars/photo.jpg`, false],
    [`projects/${P1}`, false],
  ])('%s belongs to the project: %s', (pathname, ok) => {
    expect(isProjectPhotoPath(pathname, P1)).toBe(ok)
  })
})

describe('photoSrc and photoAlt', () => {
  it('loads through the API, never straight from the store', () => {
    expect(photoSrc('abc')).toBe('/api/images?id=abc')
  })

  it('uses the caption, or "Photo of {project}"', () => {
    expect(photoAlt('Blocks on the bed', 'Sunrise')).toBe('Blocks on the bed')
    expect(photoAlt('  ', 'Sunrise')).toBe('Photo of Sunrise')
    expect(photoAlt(null, 'Sunrise')).toBe('Photo of Sunrise')
  })
})
