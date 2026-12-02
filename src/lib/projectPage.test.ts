import { describe, expect, it } from 'vitest'
import type { Fabric } from '../types/fabrics'
import type { ProjectComponent } from '../types/projects'
import {
  allocationQty,
  alreadyHaveItems,
  defaultPickQty,
  itemQty,
  kindForUnit,
  needText,
  overFreeWarning,
  pickerFabrics,
  pickerFree,
  pickQtyProblem,
  projectSummaryParts,
  setAsideToast,
  shortBy,
  shortNote,
  stillNeededItems,
} from './projectPage'

let n = 0
function item(partial: Partial<ProjectComponent> & { assigned?: number[] } = {}): ProjectComponent {
  const { assigned = [], ...rest } = partial
  n += 1
  return {
    id: `c${n}`,
    component: 'backing',
    label: null,
    required: true,
    unit: 'yards',
    qtyNeeded: 2,
    sortOrder: n,
    allocations: assigned.map((qty, i) => ({ id: `a${n}-${i}`, fabricId: `f${i}`, qty, qtyDeducted: null, fabricSnapshot: null })),
    ...rest,
  }
}

function fabric(partial: Partial<Fabric> = {}): Fabric {
  const qty = partial.qty ?? 2
  const spokenFor = partial.spokenFor ?? 0
  return {
    id: 'f1',
    kind: 'yardage',
    precutType: null,
    name: 'Navy flannel',
    fabricType: null,
    collection: null,
    maker: null,
    notes: null,
    dateAdded: '2026-11-01',
    categories: [],
    projectNames: [],
    updatedAt: '2026-11-01T00:00:00Z',
    ...partial,
    qty,
    spokenFor,
    available: qty - spokenFor,
    overCommitted: spokenFor > qty,
  }
}

describe('itemQty', () => {
  it('says the amount in the item’s unit', () => {
    expect(itemQty(item(), 1.5)).toBe('1 ½ yd')
    expect(itemQty(item({ component: 'precut_yardage', unit: 'precuts' }), 2)).toBe('2 precuts')
    expect(itemQty(item({ component: 'precut_yardage', unit: 'precuts' }), 1)).toBe('1 precut')
    expect(itemQty(item({ component: 'zipper', unit: 'each' }), 1)).toBe('1 zipper')
    expect(itemQty(item({ component: 'zipper', unit: 'each' }), 2)).toBe('2 zippers')
    expect(itemQty(item({ component: 'other', label: 'Handles', unit: 'each' }), 2)).toBe('2 handles')
  })
})

describe('stillNeededItems / alreadyHaveItems', () => {
  it('a partly covered item is on both lists; a blank amount is still needed', () => {
    const covered = item({ assigned: [2] })
    const part = item({ assigned: [0.5] })
    const none = item({ component: 'binding' })
    const blank = item({ component: 'border', qtyNeeded: null })
    const all = [covered, part, none, blank]
    expect(stillNeededItems(all)).toEqual([part, none, blank])
    expect(alreadyHaveItems(all)).toEqual([covered, part])
  })
})

describe('needText', () => {
  it('nothing set aside: "Need 2 yd"', () => {
    expect(needText(item())).toEqual({ need: 'Need 2 yd', of: null })
  })

  it('part set aside: "Need 1 ½ yd more" of the whole', () => {
    expect(needText(item({ assigned: [0.5] }))).toEqual({ need: 'Need 1 ½ yd more', of: 'of 2 yd' })
  })

  it('no amount set → null', () => {
    expect(needText(item({ qtyNeeded: null }))).toBeNull()
    expect(needText(item({ qtyNeeded: 0 }))).toBeNull()
  })
})

describe('projectSummaryParts', () => {
  const base = { dateStarted: null, dateFinished: null }

  it('ongoing: what is still needed and how many items have fabric', () => {
    const components = [
      item({ qtyNeeded: 4, assigned: [1.75] }),
      item({ component: 'binding', qtyNeeded: null }),
      item({ component: 'zipper', unit: 'each', qtyNeeded: 1 }),
      item({ component: 'border', assigned: [2] }),
    ]
    expect(projectSummaryParts({ ...base, status: 'in_progress', components, progress: { covered: 1, total: 4 } })).toEqual({
      finished: false,
      needs: '2 ¼ yd backing, binding, 1 zipper',
      have: '1 of 4 items',
    })
  })

  it('ongoing and everything covered: ready to sew', () => {
    const components = [item({ assigned: [2] })]
    expect(projectSummaryParts({ ...base, status: 'planned', components, progress: { covered: 1, total: 1 } })).toEqual({
      finished: false,
      needs: 'nothing, ready to sew',
      have: '1 of 1 item',
    })
  })

  it('finished: how many items used fabric and how long it took', () => {
    const components = [item({ assigned: [2] }), item({ component: 'binding' }), item({ component: 'border', assigned: [1] })]
    expect(
      projectSummaryParts({ status: 'finished', components, progress: { covered: 2, total: 3 }, dateStarted: '2026-03-01', dateFinished: '2026-03-08' }),
    ).toEqual({ finished: true, text: 'Used fabric from 2 items · Took 7 days' })
  })
})

describe('shortBy / shortNote', () => {
  it('not short → 0 / null', () => {
    expect(shortBy(fabric({ qty: 2, spokenFor: 2 }))).toBe(0)
    expect(shortNote(fabric({ qty: 2, spokenFor: 1 }))).toBeNull()
  })

  it('short: the spec’s sentence in the fabric’s words', () => {
    const f = fabric({ qty: 0.75, spokenFor: 1 })
    expect(shortBy(f)).toBe(0.25)
    expect(shortNote(f)).toBe('Your stash is short by ¼ yd. You have ¾ yd, and 1 yd is set aside across your projects.')
  })

  it('precuts count in packs or fat quarters', () => {
    const f = fabric({ kind: 'precut', precutType: 'Charm Pack', qty: 1, spokenFor: 3 })
    expect(shortNote(f)).toBe('Your stash is short by 2 packs. You have 1 pack, and 3 packs is set aside across your projects.')
    const fq = fabric({ kind: 'precut', precutType: 'Fat quarter', qty: 2, spokenFor: 3 })
    expect(shortNote(fq)).toContain('short by 1 fat quarter.')
  })
})

describe('allocationQty', () => {
  it('in the fabric’s own words, or the item’s unit when the fabric is gone', () => {
    const backing = item()
    expect(allocationQty({ qty: 2 }, fabric({ kind: 'precut', precutType: 'Charm Pack' }), backing)).toBe('2 packs')
    expect(allocationQty({ qty: 1.5 }, fabric(), backing)).toBe('1 ½ yd')
    expect(allocationQty({ qty: 1.5 }, undefined, backing)).toBe('1 ½ yd')
  })
})

describe('kindForUnit', () => {
  it('maps the item’s unit to a kind of fabric', () => {
    expect(kindForUnit('precuts')).toBe('precut')
    expect(kindForUnit('yards')).toBe('yardage')
    expect(kindForUnit('each')).toBeNull()
  })
})

describe('pickerFabrics', () => {
  const charm = fabric({ id: 'p1', kind: 'precut', precutType: 'Charm Pack', collection: 'Laguna Sunrise', name: null, qty: 3, spokenFor: 0 })
  const navy = fabric({ id: 'y1', name: 'Navy flannel', qty: 3, spokenFor: 2 })
  const cream = fabric({ id: 'y2', name: 'Cream solid', qty: 4, spokenFor: 0 })
  const all = [navy, charm, cream]

  it('yards: yardage first, the most free first', () => {
    expect(pickerFabrics(all, '', 'yards').map((f) => f.id)).toEqual(['y2', 'y1', 'p1'])
  })

  it('precuts: precuts first', () => {
    expect(pickerFabrics(all, '', 'precuts').map((f) => f.id)).toEqual(['p1', 'y2', 'y1'])
  })

  it('each: only by how much is free', () => {
    expect(pickerFabrics(all, '', 'each').map((f) => f.id)).toEqual(['y2', 'p1', 'y1'])
  })

  it('searches like the stash', () => {
    expect(pickerFabrics(all, 'laguna', 'yards').map((f) => f.id)).toEqual(['p1'])
    expect(pickerFabrics(all, 'NAVY flan', 'yards').map((f) => f.id)).toEqual(['y1'])
    expect(pickerFabrics(all, 'velvet', 'yards')).toEqual([])
  })
})

describe('pickerFree', () => {
  it('free, none free or short', () => {
    expect(pickerFree(fabric({ qty: 3, spokenFor: 1.5 }))).toEqual({ tone: 'free', text: '1 ½ yd free of 3 yd' })
    expect(pickerFree(fabric({ qty: 2, spokenFor: 2 }))).toEqual({ tone: 'none', text: 'none free of 2 yd' })
    expect(pickerFree(fabric({ qty: 0.75, spokenFor: 1 }))).toEqual({ tone: 'short', text: 'short by ¼ yd, all ¾ yd set aside' })
  })
})

describe('defaultPickQty', () => {
  it('what the item still needs', () => {
    expect(defaultPickQty(item({ qtyNeeded: 1.5 }), fabric({ qty: 4 }))).toBe('1 ½')
  })

  it('no more than is free, when some is free', () => {
    expect(defaultPickQty(item({ qtyNeeded: 3 }), fabric({ qty: 1.25 }))).toBe('1 ¼')
  })

  it('all it needs when none is free', () => {
    expect(defaultPickQty(item({ qtyNeeded: 2 }), fabric({ qty: 1, spokenFor: 1 }))).toBe('2')
  })

  it('precuts round up to whole packs', () => {
    expect(defaultPickQty(item({ qtyNeeded: 1.5, unit: 'precuts' }), fabric({ kind: 'precut', qty: 5 }))).toBe('2')
  })

  it('an item with no amount starts at 1', () => {
    expect(defaultPickQty(item({ qtyNeeded: null }), fabric())).toBe('1')
  })

  it('keeps a third as typed numbers, not rounded to an eighth', () => {
    expect(defaultPickQty(item({ qtyNeeded: 0.333 }), fabric({ qty: 4 }))).toBe('0.333')
  })
})

describe('pickQtyProblem', () => {
  it('fractions are fine', () => {
    expect(pickQtyProblem('1 1/2', fabric())).toBeNull()
    expect(pickQtyProblem('¾', fabric())).toBeNull()
  })

  it('unreadable, zero, or part of a pack', () => {
    expect(pickQtyProblem('lots', fabric())).toBe('Please type an amount, like 2 or 1 1/2.')
    expect(pickQtyProblem('', fabric())).toBe('Please type an amount, like 2 or 1 1/2.')
    expect(pickQtyProblem('0', fabric())).toBe('Please set aside more than 0.')
    expect(pickQtyProblem('1 1/2', fabric({ kind: 'precut' }))).toBe('Precuts are set aside in whole packs, like 1 or 2.')
    expect(pickQtyProblem('2', fabric({ kind: 'precut' }))).toBeNull()
  })
})

describe('overFreeWarning', () => {
  const f = fabric({ qty: 2, spokenFor: 1 })

  it('only when more than is free', () => {
    expect(overFreeWarning('1', f)).toBeNull()
    expect(overFreeWarning('1 1/8', f)).toMatch(/^That's more than you have free/)
    expect(overFreeWarning('nonsense', f)).toBeNull()
  })

  it('changing an amount counts what this item already has as free', () => {
    expect(overFreeWarning('1 1/2', f, 0.5)).toBeNull()
    expect(overFreeWarning('1 3/4', f, 0.5)).not.toBeNull()
  })
})

describe('setAsideToast', () => {
  it('"1 ½ yd of Navy flannel set aside"', () => {
    expect(setAsideToast(fabric(), 'Navy flannel', 1.5)).toBe('1 ½ yd of Navy flannel set aside')
  })
})
