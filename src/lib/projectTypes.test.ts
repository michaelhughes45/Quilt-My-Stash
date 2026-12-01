import { describe, expect, it } from 'vitest'
import {
  COMPONENT_KEYS,
  componentLabel,
  componentRule,
  COMPONENTS,
  isProjectType,
  PROJECT_TYPE_KEYS,
  PROJECT_TYPES,
  templateFor,
  templateProblems,
  type ComponentKey,
  type ProjectType,
} from './projectTypes'

const keys = (type: ProjectType) => templateFor(type).map((i) => i.component)
const required = (type: ProjectType) => templateFor(type).filter((i) => i.required).map((i) => i.component)

describe('COMPONENTS', () => {
  it('has every item with the prototype’s labels and units', () => {
    expect(COMPONENT_KEYS).toEqual(['precut_yardage', 'background', 'backing', 'border', 'binding', 'interfacing', 'batting', 'zipper', 'other'])
    expect(COMPONENTS.precut_yardage).toEqual({ label: 'Precut / yardage', unit: 'precuts' })
    expect(COMPONENTS.backing.unit).toBe('yards')
    expect(COMPONENTS.zipper.unit).toBe('each')
    expect(COMPONENTS.other.unit).toBe('each')
  })
})

describe('PROJECT_TYPES (PLAN.md table)', () => {
  it('lists the five types with their labels', () => {
    expect(PROJECT_TYPE_KEYS).toEqual(['quilt', 'runner', 'pillow', 'bag', 'other'])
    expect(PROJECT_TYPE_KEYS.map((t) => PROJECT_TYPES[t].label)).toEqual(['Quilt', 'Table runner', 'Pillow', 'Bag', 'Other'])
  })

  it.each(['quilt', 'runner', 'pillow'] as const)('%s: precut, backing, batting required; no zipper or other', (type) => {
    expect(required(type)).toEqual(['precut_yardage', 'backing', 'batting'])
    expect(keys(type)).toEqual(['precut_yardage', 'background', 'backing', 'border', 'binding', 'interfacing', 'batting'])
    expect(PROJECT_TYPES[type].blockSize).toBe(true)
  })

  it('bag: no border or block size; zipper and repeatable other are optional', () => {
    expect(required('bag')).toEqual(['precut_yardage', 'backing', 'batting'])
    expect(keys('bag')).toEqual(['precut_yardage', 'background', 'backing', 'binding', 'interfacing', 'batting', 'zipper', 'other'])
    expect(PROJECT_TYPES.bag.blockSize).toBe(false)
    expect(templateFor('bag').find((i) => i.component === 'other')?.repeatable).toBe(true)
    expect(templateFor('bag').find((i) => i.component === 'zipper')?.repeatable).toBe(false)
  })

  it('other: everything, all optional', () => {
    expect(keys('other')).toEqual(COMPONENT_KEYS)
    expect(required('other')).toEqual([])
  })

  it('template items carry the label and default unit', () => {
    expect(templateFor('quilt')[0]).toEqual({ component: 'precut_yardage', label: 'Precut / yardage', unit: 'precuts', required: true, repeatable: false })
  })
})

describe('componentRule', () => {
  it.each([
    ['quilt', 'backing', 'required'],
    ['quilt', 'binding', 'optional'],
    ['quilt', 'zipper', null],
    ['bag', 'border', null],
    ['bag', 'other', 'optional'],
    ['other', 'batting', 'optional'],
  ] as [ProjectType, ComponentKey, string | null][])('%s / %s → %s', (type, component, rule) => {
    expect(componentRule(type, component)).toBe(rule)
  })
})

describe('isProjectType', () => {
  it.each(['quilt', 'bag', 'other'])('%s is a type', (v) => expect(isProjectType(v)).toBe(true))
  it.each(['Quilt', 'toString', '', null, 3])('%j is not', (v) => expect(isProjectType(v)).toBe(false))
})

describe('componentLabel', () => {
  it('uses the item’s label, or an "other" item’s own name', () => {
    expect(componentLabel({ component: 'backing', label: null })).toBe('Backing')
    expect(componentLabel({ component: 'backing', label: 'ignored' })).toBe('Backing')
    expect(componentLabel({ component: 'other', label: 'Handles' })).toBe('Handles')
    expect(componentLabel({ component: 'other', label: null })).toBe('Other')
  })
})

describe('templateProblems', () => {
  const items = (...cs: ComponentKey[]) => cs.map((component) => ({ component }))

  it('none for the required items, with or without optional ones', () => {
    expect(templateProblems('quilt', items('precut_yardage', 'backing', 'batting'))).toEqual([])
    expect(templateProblems('bag', items('precut_yardage', 'backing', 'batting', 'zipper', 'other', 'other'))).toEqual([])
    expect(templateProblems('other', [])).toEqual([])
  })

  it('a missing required item', () => {
    expect(templateProblems('quilt', items('precut_yardage', 'batting'))).toEqual(['A quilt needs backing.'])
  })

  it('an item the type doesn’t have', () => {
    expect(templateProblems('quilt', items('precut_yardage', 'backing', 'batting', 'zipper'))).toEqual(['A quilt doesn’t have zipper.'])
  })

  it('the same item twice (only "other" repeats)', () => {
    expect(templateProblems('other', items('backing', 'backing', 'other', 'other'))).toEqual(['Backing is listed twice.'])
  })
})
