import { describe, expect, it } from 'vitest'
import { stashPath, stashReturnState } from './stashReturn'

describe('stashPath', () => {
  it('goes back with the sort she had', () => {
    expect(stashPath(stashReturnState('?sort=qty&dir=asc'))).toBe('/stash?sort=qty&dir=asc')
  })

  it.each([
    ['no state', null],
    ['not an object', 'sort=qty'],
    ['no search', {}],
    ['empty search', stashReturnState('')],
    ['just a question mark', stashReturnState('?')],
    ['no question mark', stashReturnState('/../signin')],
    ['a number', { stashSearch: 3 }],
    ['a hash', stashReturnState('?a=1#x')],
    ['too long', stashReturnState(`?q=${'x'.repeat(2000)}`)],
  ])('plain /stash for %s', (_, state) => expect(stashPath(state)).toBe('/stash'))
})
