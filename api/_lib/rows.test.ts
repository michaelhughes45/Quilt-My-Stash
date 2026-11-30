import { describe, expect, it } from 'vitest'
import { toCategory, toFabric, toQty, toQtyOrNull, type FabricRow } from './rows.js'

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

describe('toFabric', () => {
  const row: FabricRow = {
    id: 'f',
    kind: 'yardage',
    precut_type: null,
    name: 'Navy flannel',
    fabric_type: null,
    qty: '3.000',
    collection: null,
    maker: null,
    notes: null,
    date_added: '2026-03-05',
    updated_at: '2026-11-30T15:00:00Z',
    categories: null,
  }

  it('without projects: nothing spoken for, all available', () => {
    expect(toFabric(row)).toMatchObject({ qty: 3, spokenFor: 0, available: 3, overCommitted: false, projectNames: [], categories: [] })
  })

  it('turns the timestamp into ISO text', () => {
    expect(toFabric(row).updatedAt).toBe('2026-11-30T15:00:00.000Z')
    expect(toFabric({ ...row, updated_at: new Date('2026-11-30T15:00:00Z') }).updatedAt).toBe('2026-11-30T15:00:00.000Z')
  })

  it.each([
    ['2.250', 0.75, false],
    ['3.000', 0, false],
    ['3.500', -0.5, true],
    ['3.0000001', 0, false],
  ])('spoken for %s of 3 → available %s, short %s', (spoken, available, short) => {
    const f = toFabric({ ...row, spoken_for: spoken, project_names: ['Sunrise Lap Quilt'] })
    expect(f.available).toBe(available)
    expect(f.overCommitted).toBe(short)
    expect(f.projectNames).toEqual(['Sunrise Lap Quilt'])
  })
})

describe('toCategory', () => {
  it('turns a text count into a number', () => {
    expect(toCategory({ id: 'c', name: 'Fall', fabric_count: '4' })).toEqual({ id: 'c', name: 'Fall', fabricCount: 4 })
  })
})
