import { describe, expect, it } from 'vitest'
import type { Fabric } from '../types/fabrics'
import { fabricSchema } from './validations/fabrics'
import {
  addYards,
  draftFromFabric,
  draftToInput,
  newFabricDraft,
  qtyToText,
  stepCount,
  switchKind,
  yardsPreview,
} from './fabricDraft'
import { CUSTOM_PRECUT } from './fabricOptions'

const fabric = (over: Partial<Fabric> = {}): Fabric => ({
  id: '0b6f8f2e-6a49-4a8e-9a55-3f1a2b9c7d10',
  kind: 'yardage',
  precutType: null,
  name: 'Navy flannel',
  fabricType: 'Flannel',
  qty: 1.5,
  collection: null,
  maker: 'Shannon Fabrics',
  notes: null,
  dateAdded: '2026-03-05',
  categories: [{ id: 'c1', name: 'Children' }],
  spokenFor: 0,
  projectNames: [],
  available: 1.5,
  overCommitted: false,
  updatedAt: '2026-03-05T12:00:00Z',
  ...over,
})

describe('qtyToText', () => {
  it.each([
    [1.5, '1 ½'],
    [0.75, '¾'],
    [3, '3'],
    [0, '0'],
    [0.333, '0.333'],
    [2.1, '2.1'],
  ])('%s → %s', (n, text) => expect(qtyToText(n)).toBe(text))
})

describe('newFabricDraft', () => {
  it('starts as one Charm Pack added today', () => {
    const d = newFabricDraft('2026-11-30')
    expect(d).toMatchObject({ kind: 'precut', precutChoice: 'Charm Pack', qtyText: '1', dateAdded: '2026-11-30', categoryNames: [] })
  })

  it('passes the schema as it is', () => {
    expect(fabricSchema.safeParse(draftToInput(newFabricDraft('2026-11-30'))).success).toBe(true)
  })
})

describe('draftFromFabric', () => {
  it('copies a yardage fabric with its amount as text', () => {
    expect(draftFromFabric(fabric())).toMatchObject({
      kind: 'yardage',
      name: 'Navy flannel',
      fabricType: 'Flannel',
      collection: '',
      maker: 'Shannon Fabrics',
      notes: '',
      qtyText: '1 ½',
      categoryNames: ['Children'],
    })
  })

  it('keeps a listed precut type in the dropdown', () => {
    const d = draftFromFabric(fabric({ kind: 'precut', precutType: 'Jelly Roll', qty: 2 }))
    expect(d).toMatchObject({ precutChoice: 'Jelly Roll', customType: '', qtyText: '2' })
  })

  it('puts an unlisted precut type in the "Something else" field', () => {
    const d = draftFromFabric(fabric({ kind: 'precut', precutType: 'Mini Charm Pack', qty: 3 }))
    expect(d).toMatchObject({ precutChoice: CUSTOM_PRECUT, customType: 'Mini Charm Pack' })
  })

  it('round-trips through the schema unchanged', () => {
    const f = fabric({ notes: 'Soft', collection: 'Cuddle' })
    const parsed = fabricSchema.parse(draftToInput(draftFromFabric(f)))
    expect(parsed).toMatchObject({
      kind: 'yardage',
      name: 'Navy flannel',
      fabricType: 'Flannel',
      qty: 1.5,
      collection: 'Cuddle',
      notes: 'Soft',
      dateAdded: '2026-03-05',
      categoryNames: ['Children'],
    })
  })
})

describe('draftToInput', () => {
  it('sends the custom precut type and no fabric type for a precut', () => {
    const d = { ...newFabricDraft('2026-11-30'), precutChoice: CUSTOM_PRECUT, customType: 'Mini Charm Pack', fabricType: 'Cotton' }
    expect(draftToInput(d)).toMatchObject({ precutType: 'Mini Charm Pack', fabricType: null })
  })

  it('sends no precut type for yardage', () => {
    const d = { ...newFabricDraft('2026-11-30'), kind: 'yardage' as const, name: 'Red gingham', qtyText: '3/4' }
    expect(draftToInput(d)).toMatchObject({ precutType: null, qty: '3/4' })
    expect(fabricSchema.parse(draftToInput(d)).qty).toBe(0.75)
  })

  it('lets the schema refuse half a precut', () => {
    const d = { ...newFabricDraft('2026-11-30'), qtyText: '1/2' }
    const result = fabricSchema.safeParse(draftToInput(d))
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]).toMatchObject({ path: ['qty'] })
  })

  it('lets the schema refuse an empty custom precut type', () => {
    const d = { ...newFabricDraft('2026-11-30'), precutChoice: CUSTOM_PRECUT, customType: '  ' }
    const result = fabricSchema.safeParse(draftToInput(d))
    expect(result.error?.issues.map((i) => i.path[0])).toEqual(['precutType'])
  })
})

describe('switchKind', () => {
  it('keeps shared fields and clears the amount', () => {
    const d = { ...newFabricDraft('2026-11-30'), collection: 'Laguna', categoryNames: ['Floral'], qtyText: '3' }
    expect(switchKind(d, 'yardage')).toMatchObject({ kind: 'yardage', collection: 'Laguna', categoryNames: ['Floral'], qtyText: '' })
  })

  it('does nothing when the kind is the same', () => {
    const d = newFabricDraft('2026-11-30')
    expect(switchKind(d, 'precut')).toBe(d)
  })
})

describe('stepCount', () => {
  it.each([
    ['1', 1, '2'],
    ['1', -1, '0'],
    ['0', -1, '0'],
    ['', 1, '1'],
    ['abc', 1, '1'],
    ['2.4', 1, '3'],
    ['9999', 1, '9999'],
  ])('%j %s → %s', (text, delta, out) => expect(stepCount(text, delta)).toBe(out))
})

describe('addYards', () => {
  it.each([
    ['', 0.25, '¼'],
    ['1', 0.5, '1 ½'],
    ['1 1/2', 0.75, '2 ¼'],
    ['¾', 1, '1 ¾'],
    ['nonsense', 1, '1'],
    ['1/3', 0.25, '0.583'],
    ['9999', 1, '9999'],
  ])('%j + %s → %s', (text, amount, out) => expect(addYards(text, amount)).toBe(out))
})

describe('yardsPreview', () => {
  it('reads the amount back in words', () => {
    expect(yardsPreview('1 1/2')).toBe("That's 1 ½ yd.")
    expect(yardsPreview('.75')).toBe("That's ¾ yd.")
  })

  it('says nothing for text that is not an amount yet', () => {
    expect(yardsPreview('')).toBeNull()
    expect(yardsPreview('1 1/')).toBeNull()
  })
})
