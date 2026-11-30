import { describe, expect, it } from 'vitest'
import {
  formatQty,
  formatQtyUnit,
  isPositive,
  isWholeNumber,
  parseQty,
  qtyEquals,
  QUICK_YARDS,
  roundQty,
  unitFor,
} from './fractions'

describe('parseQty', () => {
  it.each([
    ['2', 2],
    ['0', 0],
    ['1.5', 1.5],
    ['.5', 0.5],
    ['2.', 2],
    ['3/4', 0.75],
    ['3/2', 1.5],
    ['1 1/2', 1.5],
    ['1-1/2', 1.5],
    ['1 - 1/2', 1.5],
    ['1½', 1.5],
    ['1 ½', 1.5],
    ['¼', 0.25],
    ['½', 0.5],
    ['¾', 0.75],
    ['⅛', 0.125],
    ['⅜', 0.375],
    ['⅝', 0.625],
    ['2⅞', 2.875],
    ['⅓', 0.333],
    ['1⅔', 1.667],
    ['  1 3/4  ', 1.75],
    ['1   1/2', 1.5],
    ['2 yd', 2],
    ['2 yds', 2],
    ['1 ½ yards', 1.5],
    ['3/4yd', 0.75],
    ['1 YD.', 1],
    ['9999', 9999],
  ])('reads %j as %d', (input, expected) => {
    expect(parseQty(input)).toBe(expected)
  })

  it.each([
    '',
    '   ',
    '-1',
    '-1/2',
    '- 1',
    '1/0',
    '0/0',
    '1 1/0',
    'abc',
    'yd',
    '1,5',
    '1..5',
    '1/2/3',
    '1 1 1',
    '1.5 1/2',
    '1 3/2',
    '1/2 1/2',
    '½½',
    '1e3',
    'Infinity',
    '10000',
    '9999.5',
  ])('refuses %j', (input) => {
    expect(parseQty(input)).toBeNull()
  })

  it('refuses very long input quickly', () => {
    const start = performance.now()
    expect(parseQty('1'.repeat(100_000) + 'a')).toBeNull()
    expect(parseQty('1' + ' '.repeat(100_000) + 'x')).toBeNull()
    expect(performance.now() - start).toBeLessThan(50)
  })

  it('round-trips the PLAN.md check: "1 1/2" → 1.5 → "1 ½"', () => {
    const value = parseQty('1 1/2')
    expect(value).toBe(1.5)
    expect(formatQty(value ?? 0)).toBe('1 ½')
  })
})

describe('formatQty', () => {
  it.each([
    [0, '0'],
    [2, '2'],
    [1.5, '1 ½'],
    [0.75, '¾'],
    [0.125, '⅛'],
    [0.25, '¼'],
    [0.375, '⅜'],
    [0.625, '⅝'],
    [2.875, '2 ⅞'],
    [1.97, '2'],
    [0.06, '0'],
    [0.0625, '⅛'],
    [0.9999, '1'],
    [1.9375, '2'],
    [0.333, '⅜'],
    [12.25, '12 ¼'],
    [-0.5, '-½'],
    [-1.5, '-1 ½'],
    [-0.01, '0'],
    [Number.NaN, '0'],
    [Number.POSITIVE_INFINITY, '0'],
  ])('shows %d as %j', (n, expected) => {
    expect(formatQty(n)).toBe(expected)
  })
})

describe('formatQtyUnit', () => {
  it.each([
    [1.5, 'yards', undefined, '1 ½ yd'],
    [1, 'yards', undefined, '1 yd'],
    [0.75, 'yards', 'Charm Pack', '¾ yd'],
    [1, 'precuts', 'Charm Pack', '1 Charm Pack'],
    [3, 'precuts', 'Charm Pack', '3 Charm Packs'],
    [0, 'precuts', 'Charm Pack', '0 Charm Packs'],
    [2, 'precuts', 'Jelly Roll', '2 Jelly Rolls'],
    [2, 'precuts', 'Fat Eighth', '2 Fat Eighths'],
    [2, 'precuts', 'Honey Bun', '2 Honey Buns'],
    [2, 'precuts', 'Fat Quarters', '2 Fat Quarters'],
    [2, 'precuts', 'Mini Batch', '2 Mini Batches'],
    [1, 'precuts', undefined, '1 pack'],
    [2, 'precuts', undefined, '2 packs'],
    [2, 'precuts', '  ', '2 packs'],
    [1, 'each', 'zipper', '1 zipper'],
    [2, 'each', 'zipper', '2 zippers'],
    [3, 'each', 'strap', '3 straps'],
    [2, 'each', 'glass', '2 glasses'],
    [2, 'each', 'pocket', '2 pockets'],
    [2, 'each', 'body', '2 bodies'],
    [2, 'each', undefined, '2'],
    [0.9999, 'each', 'zipper', '1 zipper'],
  ] as const)('%d %s %j → %j', (n, unit, name, expected) => {
    expect(formatQtyUnit(n, unit, name)).toBe(expected)
  })
})

describe('unitFor', () => {
  it('counts precuts by the pack and yardage by the yard', () => {
    expect(unitFor('precut')).toBe('precuts')
    expect(unitFor('yardage')).toBe('yards')
  })
})

describe('tolerance helpers', () => {
  it('treats a sum of eighths as equal to the whole', () => {
    let sum = 0
    for (let i = 0; i < 8; i++) sum += 0.125
    expect(qtyEquals(sum, 1)).toBe(true)
    expect(qtyEquals(0.125 * 8, 1)).toBe(true)
    expect(qtyEquals(0.1 + 0.2, 0.3)).toBe(true)
    expect(qtyEquals(1, 1.125)).toBe(false)
  })

  it('knows whole numbers', () => {
    expect(isWholeNumber(3)).toBe(true)
    expect(isWholeNumber(0)).toBe(true)
    expect(isWholeNumber(0.1 * 3 * 10)).toBe(true)
    expect(isWholeNumber(2.5)).toBe(false)
    expect(isWholeNumber(1.125)).toBe(false)
  })

  it('knows positive amounts', () => {
    expect(isPositive(0.125)).toBe(true)
    expect(isPositive(0)).toBe(false)
    expect(isPositive(1e-9)).toBe(false)
    expect(isPositive(1.5 - 1.5)).toBe(false)
    expect(isPositive(-1)).toBe(false)
  })
})

describe('roundQty', () => {
  it.each([
    [1.5, 1.5],
    [1 / 3, 0.333],
    [2 / 3, 0.667],
    [1.0005, 1.001],
    [1.2344, 1.234],
    [0.1 + 0.2, 0.3],
    [-1.0005, -1.001],
    [-0.0001, 0],
  ])('rounds %d to %d', (n, expected) => {
    expect(roundQty(n)).toBe(expected)
  })
})

describe('QUICK_YARDS', () => {
  it('offers ¼ ½ ¾ 1', () => {
    expect(QUICK_YARDS.map(formatQty)).toEqual(['¼', '½', '¾', '1'])
  })
})
