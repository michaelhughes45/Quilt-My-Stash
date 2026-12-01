import { describe, expect, it } from 'vitest'
import { addCategoryName, unusedCategories } from './categoryNames'

const existing = ['Children', 'Christmas', 'Patriotic']

describe('addCategoryName', () => {
  it('adds a new name, trimmed', () => {
    expect(addCategoryName([], '  Baby  ', existing)).toEqual({ names: ['Baby'] })
  })

  it('uses the saved spelling of an existing category', () => {
    expect(addCategoryName(['Patriotic'], 'christmas', existing)).toEqual({ names: ['Patriotic', 'Christmas'] })
  })

  it('leaves the list alone when she already chose it', () => {
    const chosen = ['Children']
    expect(addCategoryName(chosen, 'CHILDREN', existing)).toEqual({ names: chosen })
  })

  it('refuses an empty name', () => {
    expect(addCategoryName([], '   ', existing)).toEqual({ error: 'Please type a category name.' })
  })

  it('refuses a name over 40 letters', () => {
    expect(addCategoryName([], 'x'.repeat(41), existing)).toEqual({
      error: 'Please keep category names to 40 letters or fewer.',
    })
  })

  it('refuses a 21st category', () => {
    const twenty = Array.from({ length: 20 }, (_, i) => `Cat ${i}`)
    expect(addCategoryName(twenty, 'One more', existing)).toEqual({ error: 'Please use 20 categories or fewer.' })
  })
})

describe('unusedCategories', () => {
  it('leaves out the ones she chose, in any capitals', () => {
    expect(unusedCategories(existing, ['children'])).toEqual(['Christmas', 'Patriotic'])
  })
})
