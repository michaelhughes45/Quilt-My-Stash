import { describe, expect, it } from 'vitest'
import { fitWithin, PhotoReadError } from './imageResize'

describe('fitWithin', () => {
  it.each([
    [4032, 3024, { width: 1600, height: 1200 }],
    [3024, 4032, { width: 1200, height: 1600 }],
    [8000, 1000, { width: 1600, height: 200 }],
    [1600, 900, { width: 1600, height: 900 }],
    [800, 600, { width: 800, height: 600 }],
    [10000, 3, { width: 1600, height: 1 }],
  ])('%i x %i → %o (never bigger, same shape)', (w, h, size) => {
    expect(fitWithin(w, h)).toEqual(size)
  })

  it.each([
    [0, 100],
    [100, 0],
    [Number.NaN, 100],
  ])('a picture with no size (%s x %s) is refused', (w, h) => {
    expect(() => fitWithin(w, h)).toThrow(PhotoReadError)
  })
})
