import { describe, expect, it } from 'vitest'
import { toQty, toQtyOrNull } from './rows.js'

describe('toQty', () => {
  it.each([
    ['1.500', 1.5],
    ['0.000', 0],
    ['0.333', 0.333],
    ['9999.000', 9999],
    [2.125, 2.125],
  ])('%s → %s', (input, expected) => {
    expect(toQty(input)).toBe(expected)
  })

  it.each(['', '  ', 'abc', 'NaN', 'Infinity'])('throws on %j', (input) => {
    expect(() => toQty(input)).toThrow()
  })
})

describe('toQtyOrNull', () => {
  it('keeps null', () => expect(toQtyOrNull(null)).toBeNull())
  it('converts a value', () => expect(toQtyOrNull('0.750')).toBe(0.75))
})
