import { describe, expect, it } from 'vitest'
import { categorySchema, fabricSchema } from './fabrics'

const precut = { kind: 'precut', precutType: 'Charm Pack', qty: 2 }
const yardage = { kind: 'yardage', name: 'Navy flannel', qty: '1 1/2' }

function errorsFor(input: unknown) {
  const result = fabricSchema.safeParse(input)
  if (result.success) return null
  return Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]))
}

describe('fabricSchema', () => {
  it('accepts a precut and fills in nulls and an empty category list', () => {
    expect(fabricSchema.parse(precut)).toEqual({
      kind: 'precut',
      precutType: 'Charm Pack',
      name: null,
      fabricType: null,
      collection: null,
      maker: null,
      notes: null,
      qty: 2,
      dateAdded: undefined,
      today: undefined,
      categoryNames: [],
    })
  })

  it('reads fractions for yardage', () => {
    expect(fabricSchema.parse(yardage).qty).toBe(1.5)
    expect(fabricSchema.parse({ ...yardage, qty: '¾' }).qty).toBe(0.75)
    expect(fabricSchema.parse({ ...yardage, qty: '2 yds' }).qty).toBe(2)
    expect(fabricSchema.parse({ ...yardage, qty: 0.3333333 }).qty).toBe(0.333)
  })

  it('accepts 0 and 9999', () => {
    expect(fabricSchema.parse({ ...yardage, qty: 0 }).qty).toBe(0)
    expect(fabricSchema.parse({ ...yardage, qty: '9999' }).qty).toBe(9999)
  })

  it.each([
    ['a fraction of a precut', { ...precut, qty: '1 1/2' }, 'qty'],
    ['a precut without a type', { ...precut, precutType: '  ' }, 'precutType'],
    ['yardage without a name', { ...yardage, name: '' }, 'name'],
    ['a negative amount', { ...yardage, qty: -1 }, 'qty'],
    ['too much', { ...yardage, qty: 10000 }, 'qty'],
    ['unreadable text', { ...yardage, qty: 'lots' }, 'qty'],
    ['an empty amount', { ...yardage, qty: '' }, 'qty'],
    ['a missing amount', { kind: 'yardage', name: 'x' }, 'qty'],
    ['not a number', { ...yardage, qty: Number.NaN }, 'qty'],
    ['an unknown kind', { ...yardage, kind: 'bolt' }, 'kind'],
    ['a bad date', { ...yardage, dateAdded: '2026-02-30' }, 'dateAdded'],
    ['a bad today', { ...yardage, today: 'yesterday' }, 'today'],
    ['a long name', { ...yardage, name: 'x'.repeat(121) }, 'name'],
    ['a long precut type', { ...precut, precutType: 'x'.repeat(61) }, 'precutType'],
    ['a long maker', { ...yardage, maker: 'x'.repeat(81) }, 'maker'],
    ['long notes', { ...yardage, notes: 'x'.repeat(2001) }, 'notes'],
    ['an empty category', { ...yardage, categoryNames: ['  '] }, 'categoryNames.0'],
    ['a long category', { ...yardage, categoryNames: ['x'.repeat(41)] }, 'categoryNames.0'],
    ['too many categories', { ...yardage, categoryNames: Array.from({ length: 21 }, (_, i) => `c${i}`) }, 'categoryNames'],
  ])('refuses %s', (_label, input, field) => {
    expect(errorsFor(input)).toHaveProperty([field])
  })

  it('reports every problem at once, not one per save', () => {
    expect(Object.keys(errorsFor({ kind: 'yardage', name: '', qty: 'lots' }) ?? {}).sort()).toEqual(['name', 'qty'])
    expect(Object.keys(errorsFor({ kind: 'precut', precutType: '', qty: '1 1/2', maker: 'x'.repeat(81) }) ?? {}).sort()).toEqual([
      'maker',
      'precutType',
      'qty',
    ])
  })

  it('refuses a body that isn’t an object', () => {
    expect(errorsFor(null)).not.toBeNull()
    expect(errorsFor('fabric')).not.toBeNull()
  })

  it('trims text and turns empty strings into null', () => {
    const v = fabricSchema.parse({ ...yardage, name: '  Navy  ', maker: '', collection: '   ', notes: ' hi ' })
    expect(v).toMatchObject({ name: 'Navy', maker: null, collection: null, notes: 'hi' })
  })

  it('drops the precut type for yardage and keeps a description on a precut', () => {
    expect(fabricSchema.parse({ ...yardage, precutType: 'Jelly Roll' }).precutType).toBeNull()
    expect(fabricSchema.parse({ ...precut, name: 'Bright ones' }).name).toBe('Bright ones')
  })

  it('stores a precut count of "3" or 3.0000001 as 3', () => {
    expect(fabricSchema.parse({ ...precut, qty: '3' }).qty).toBe(3)
    expect(fabricSchema.parse({ ...precut, qty: 3.0000001 }).qty).toBe(3)
  })

  it('removes repeated category names in any capitals, keeping the first spelling', () => {
    const v = fabricSchema.parse({ ...yardage, categoryNames: [' Christmas ', 'christmas', 'Fall', 'FALL'] })
    expect(v.categoryNames).toEqual(['Christmas', 'Fall'])
  })

  it('ignores user_id and other unknown fields', () => {
    const v = fabricSchema.parse({ ...yardage, user_id: 'someone-else', userId: 'x' })
    expect(v).not.toHaveProperty('user_id')
    expect(v).not.toHaveProperty('userId')
  })

  it('keeps dateAdded and today', () => {
    const v = fabricSchema.parse({ ...yardage, dateAdded: '2026-03-05', today: '2026-11-30' })
    expect(v).toMatchObject({ dateAdded: '2026-03-05', today: '2026-11-30' })
  })
})

describe('categorySchema', () => {
  it('trims the name', () => {
    expect(categorySchema.parse({ name: '  Fall ' })).toEqual({ name: 'Fall' })
  })

  it.each([{ name: '' }, { name: '   ' }, { name: 'x'.repeat(41) }, {}, { name: 3 }])('refuses %j', (input) => {
    expect(categorySchema.safeParse(input).success).toBe(false)
  })
})
