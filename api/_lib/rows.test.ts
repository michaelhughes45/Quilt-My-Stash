import { describe, expect, it } from 'vitest'
import { toCategory, toFabric, toProject, toQty, toQtyOrNull, type FabricRow, type ProjectRow } from './rows.js'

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
    spoken_for: '0',
    project_names: [],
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

describe('toProject', () => {
  const row: ProjectRow = {
    id: 'p',
    name: 'Sunrise Lap Quilt',
    type: 'quilt',
    status: 'in_progress',
    finished_size: '60" x 72"',
    block_size: '12"',
    date_started: '2026-09-14',
    date_finished: null,
    created_at: '2026-09-14T12:00:00Z',
    updated_at: new Date('2026-11-12T12:00:00Z'),
    components: [
      {
        id: 'k1', component: 'precut_yardage', label: null, required: true, unit: 'precuts', qty_needed: 2, sort_order: 0,
        allocations: [{ id: 'a1', fabric_id: 'f1', qty: 2, qty_deducted: null, fabric_snapshot: null }],
      },
      {
        id: 'k2', component: 'backing', label: null, required: true, unit: 'yards', qty_needed: '4.000', sort_order: 1,
        allocations: [{ id: 'a2', fabric_id: 'f8', qty: '2.250', qty_deducted: null, fabric_snapshot: null }],
      },
      { id: 'k3', component: 'binding', label: null, required: false, unit: 'yards', qty_needed: null, sort_order: 2, allocations: null },
    ],
  }

  it('maps the project, its items and their fabric, with numbers and ISO times', () => {
    const p = toProject(row)
    expect(p).toMatchObject({
      finishedSize: '60" x 72"',
      blockSize: '12"',
      dateStarted: '2026-09-14',
      dateFinished: null,
      createdAt: '2026-09-14T12:00:00.000Z',
      updatedAt: '2026-11-12T12:00:00.000Z',
    })
    expect(p.components[1]).toEqual({
      id: 'k2', component: 'backing', label: null, required: true, unit: 'yards', qtyNeeded: 4, sortOrder: 1,
      allocations: [{ id: 'a2', fabricId: 'f8', qty: 2.25, qtyDeducted: null, fabricSnapshot: null }],
    })
    expect(p.components[2].allocations).toEqual([])
  })

  it('counts covered items and names the rest', () => {
    const p = toProject(row)
    expect(p.progress).toEqual({ covered: 1, total: 3 })
    expect(p.stillNeedLabels).toEqual(['Backing', 'Binding'])
  })

  it('a project with no items', () => {
    expect(toProject({ ...row, components: null })).toMatchObject({ components: [], progress: { covered: 0, total: 0 }, stillNeedLabels: [] })
  })
})
