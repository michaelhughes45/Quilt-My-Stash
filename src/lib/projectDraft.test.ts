import { describe, expect, it } from 'vitest'
import {
  addOther,
  blankAmounts,
  canAddOther,
  changeType,
  checklistItems,
  draftToInput,
  isDraftChanged,
  itemCount,
  newProjectDraft,
  projectFormErrors,
  removeOther,
  updateItem,
  updateOther,
  type ProjectDraft,
} from './projectDraft'
import { LIMITS } from './limits'
import { projectCreateSchema } from './validations/projects'

const ticked = (d: ProjectDraft) =>
  checklistItems(d.type)
    .filter(({ component }) => d.items[component]?.on)
    .map(({ component }) => component)

const named = (d: ProjectDraft): ProjectDraft => ({ ...d, name: 'Spring Baskets', finishedSize: '60" x 72"' })

describe('checklistItems', () => {
  it('lists each type’s items in form order, without "other"', () => {
    expect(checklistItems('quilt').map((i) => i.component)).toEqual([
      'precut_yardage',
      'background',
      'backing',
      'border',
      'binding',
      'interfacing',
      'batting',
    ])
    expect(checklistItems('runner')).toEqual(checklistItems('quilt'))
    expect(checklistItems('pillow')).toEqual(checklistItems('quilt'))
    expect(checklistItems('bag').map((i) => i.component)).toEqual([
      'precut_yardage',
      'background',
      'backing',
      'binding',
      'interfacing',
      'batting',
      'zipper',
    ])
    expect(checklistItems('other').every((i) => !i.required)).toBe(true)
    expect(checklistItems('other')).toHaveLength(8)
  })
})

describe('newProjectDraft', () => {
  it('starts a quilt with the required items ticked, no amounts, units from COMPONENTS', () => {
    const d = newProjectDraft()
    expect(d.type).toBe('quilt')
    expect(ticked(d)).toEqual(['precut_yardage', 'backing', 'batting'])
    expect(d.items.precut_yardage).toEqual({ on: true, qtyText: '', unit: 'precuts' })
    expect(d.items.border).toEqual({ on: false, qtyText: '', unit: 'yards' })
    expect(d.others).toEqual([])
  })

  it('ticks nothing for Other', () => {
    expect(ticked(newProjectDraft('other'))).toEqual([])
  })
})

describe('changeType', () => {
  it('keeps amounts and units for items the new type also has', () => {
    let d = updateItem(newProjectDraft(), 'backing', { qtyText: '4' })
    d = updateItem(d, 'binding', { on: true, qtyText: '1/2', unit: 'each' })
    const bag = changeType(d, 'bag')
    expect(bag.items.backing).toEqual({ on: true, qtyText: '4', unit: 'yards' })
    expect(bag.items.binding).toEqual({ on: true, qtyText: '1/2', unit: 'each' })
    expect(bag.items.zipper).toEqual({ on: false, qtyText: '', unit: 'each' })
  })

  it('ticks the new type’s required items and keeps hidden items for switching back', () => {
    let d = changeType(newProjectDraft(), 'other')
    expect(ticked(d)).toEqual(['precut_yardage', 'backing', 'batting'])
    d = updateItem(d, 'zipper', { on: true, qtyText: '2' })
    d = updateItem(d, 'border', { on: true, qtyText: '1' })
    const bag = changeType(d, 'bag')
    expect(ticked(bag)).not.toContain('border')
    expect(changeType(bag, 'quilt').items.border).toEqual({ on: true, qtyText: '1', unit: 'yards' })
  })

  it('does nothing for the same type', () => {
    const d = newProjectDraft()
    expect(changeType(d, 'quilt')).toBe(d)
  })
})

describe('updateItem', () => {
  it('never unticks a required item', () => {
    const d = updateItem(newProjectDraft(), 'backing', { on: false })
    expect(d.items.backing?.on).toBe(true)
  })

  it('ticks and unticks optional items', () => {
    const on = updateItem(newProjectDraft(), 'border', { on: true })
    expect(on.items.border?.on).toBe(true)
    expect(updateItem(on, 'border', { on: false }).items.border?.on).toBe(false)
  })
})

describe('other rows', () => {
  it('adds rows with their own keys, counted in each', () => {
    const first = addOther(newProjectDraft('bag'))
    const second = addOther(first.draft)
    expect(first.key).toBe(1)
    expect(second.key).toBe(2)
    expect(second.draft.others[1]).toEqual({ key: 2, label: '', qtyText: '', unit: 'each' })
  })

  it('updates and removes one row', () => {
    const { draft } = addOther(addOther(newProjectDraft('bag')).draft)
    const changed = updateOther(draft, 2, { label: 'Handles' })
    expect(changed.others.map((o) => o.label)).toEqual(['', 'Handles'])
    expect(removeOther(changed, 1).others.map((o) => o.key)).toEqual([2])
  })

  it('stops at the item limit and only for types that allow them', () => {
    expect(canAddOther(newProjectDraft('quilt'))).toBe(false)
    let d = newProjectDraft('bag')
    while (canAddOther(d)) d = addOther(d).draft
    expect(itemCount(d)).toBe(LIMITS.componentsPerProject)
  })
})

describe('draftToInput', () => {
  it('sends ticked items in order, amounts as typed', () => {
    const d = updateItem(named(newProjectDraft()), 'backing', { qtyText: '4 1/2' })
    const { input, rows } = draftToInput(d)
    expect(input.components).toEqual([
      { component: 'precut_yardage', label: null, unit: 'precuts', qtyNeeded: '' },
      { component: 'backing', label: null, unit: 'yards', qtyNeeded: '4 1/2' },
      { component: 'batting', label: null, unit: 'yards', qtyNeeded: '' },
    ])
    expect(rows).toEqual([{ qty: 'item-precut_yardage' }, { qty: 'item-backing' }, { qty: 'item-batting' }])
  })

  it('a quilt with blank amounts passes the shared schema', () => {
    const parsed = projectCreateSchema.parse(draftToInput(named(newProjectDraft())).input)
    expect(parsed.components.map((c) => [c.component, c.qtyNeeded])).toEqual([
      ['precut_yardage', null],
      ['backing', null],
      ['batting', null],
    ])
  })

  it('sends named "other" rows and leaves blank ones out', () => {
    let d = named(newProjectDraft('bag'))
    d = addOther(addOther(d).draft).draft
    d = updateOther(d, 2, { label: 'Handles', qtyText: '2' })
    const { input, rows } = draftToInput(d)
    expect(input.components.at(-1)).toEqual({ component: 'other', label: 'Handles', unit: 'each', qtyNeeded: '2' })
    expect(rows.at(-1)).toEqual({ qty: 'other-2-qty', label: 'other-2-label' })
    expect(input.components.filter((c) => c.component === 'other')).toHaveLength(1)
    expect(projectCreateSchema.safeParse(input).success).toBe(true)
  })

  it('drops "other" rows and block size for types without them', () => {
    let d = addOther(named(newProjectDraft('bag'))).draft
    d = updateOther({ ...d, blockSize: '12"' }, 1, { label: 'Handles' })
    expect(draftToInput(changeType(d, 'quilt')).input.components.some((c) => c.component === 'other')).toBe(false)
    expect(draftToInput(d).input.blockSize).toBeNull()
    expect(draftToInput(changeType(d, 'quilt')).input.blockSize).toBe('12"')
  })
})

describe('projectFormErrors', () => {
  it('puts item problems under their rows and the rest under their fields', () => {
    let d = { ...newProjectDraft('bag'), finishedSize: '10"' }
    d = updateItem(d, 'backing', { qtyText: 'lots' })
    d = addOther(d).draft
    d = updateOther(d, 1, { label: 'x'.repeat(61) })
    const { input, rows } = draftToInput(d)
    const result = projectCreateSchema.safeParse(input)
    expect(result.success).toBe(false)
    const errors = projectFormErrors(result.error?.issues ?? [], rows)
    expect(Object.keys(errors).sort()).toEqual(['item-backing', 'name', 'other-1-label'])
    expect(errors.name).toBe('Give the project a name.')
    expect(errors['item-backing']).toBe('Please type an amount, like 2 or 1 1/2.')
  })

  it('files list problems under components', () => {
    expect(projectFormErrors([{ path: ['components'], message: 'A quilt needs backing.' }], [])).toEqual({
      components: 'A quilt needs backing.',
    })
  })
})

describe('isDraftChanged', () => {
  it('is false for a fresh form', () => {
    expect(isDraftChanged(newProjectDraft())).toBe(false)
  })

  it('is true once she types or changes something', () => {
    expect(isDraftChanged({ ...newProjectDraft(), name: 'A' })).toBe(true)
    expect(isDraftChanged(changeType(newProjectDraft(), 'bag'))).toBe(true)
    expect(isDraftChanged(updateItem(newProjectDraft(), 'border', { on: true }))).toBe(true)
    expect(isDraftChanged(addOther(newProjectDraft('bag')).draft)).toBe(true)
  })

  it('is false after switching type and back with nothing typed', () => {
    expect(isDraftChanged(changeType(changeType(newProjectDraft(), 'bag'), 'quilt'))).toBe(false)
  })
})

describe('blankAmounts', () => {
  it('counts saved items with no amount', () => {
    const d = updateItem(newProjectDraft(), 'backing', { qtyText: '4' })
    expect(blankAmounts(d)).toBe(2)
  })
})
