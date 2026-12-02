import { describe, expect, it } from 'vitest'
import type { Fabric } from '../types/fabrics'
import type { ProjectDetail } from '../types/projects'
import { adjustFabric, applyAllocationChange, isTempId, newerDetail, optimisticChange, usesFabric } from './projectCache'

function fabric(id: string, qty: number, spokenFor: number, projectNames: string[] = []): Fabric {
  return {
    id,
    kind: 'yardage',
    precutType: null,
    name: id,
    fabricType: null,
    qty,
    collection: null,
    maker: null,
    notes: null,
    dateAdded: '2026-11-01',
    categories: [],
    spokenFor,
    projectNames,
    available: qty - spokenFor,
    overCommitted: spokenFor > qty,
    updatedAt: '2026-11-01T00:00:00Z',
  }
}

const alloc = (id: string, fabricId: string, qty: number) => ({ id, fabricId, qty, qtyDeducted: null, fabricSnapshot: null })

function project(): ProjectDetail {
  return {
    id: 'p1',
    name: 'Lap quilt',
    type: 'quilt',
    status: 'in_progress',
    finishedSize: '60 x 72',
    blockSize: null,
    mainImageId: null,
    images: [],
    dateStarted: '2026-11-01',
    dateFinished: null,
    createdAt: '',
    updatedAt: '',
    components: [
      { id: 'c1', component: 'backing', label: null, required: true, unit: 'yards', qtyNeeded: 2, sortOrder: 0, allocations: [alloc('a1', 'navy', 1)] },
      { id: 'c2', component: 'binding', label: null, required: false, unit: 'yards', qtyNeeded: 0.5, sortOrder: 1, allocations: [] },
    ],
    progress: { covered: 0, total: 2 },
    stillNeedLabels: ['Backing', 'Binding'],
    noteText: '',
    fabrics: [fabric('navy', 3, 1, ['Lap quilt'])],
  }
}

describe('applyAllocationChange', () => {
  it('add: a new fabric on an item, totals worked out again', () => {
    const r = applyAllocationChange(project(), { type: 'add', componentId: 'c2', fabricId: 'red', qty: 0.5, tempId: 'new-1' })
    expect(r?.delta).toBe(0.5)
    expect(r?.fabricId).toBe('red')
    expect(r?.detail.components[1].allocations).toEqual([alloc('new-1', 'red', 0.5)])
    expect(r?.detail.progress).toEqual({ covered: 1, total: 2 })
    expect(r?.detail.stillNeedLabels).toEqual(['Backing'])
  })

  it('add: the same fabric again adds to what is set aside', () => {
    const r = applyAllocationChange(project(), { type: 'add', componentId: 'c1', fabricId: 'navy', qty: 1, tempId: 'new-1' })
    expect(r?.detail.components[0].allocations).toEqual([alloc('a1', 'navy', 2)])
    expect(r?.delta).toBe(1)
    expect(r?.detail.stillNeedLabels).toEqual(['Binding'])
  })

  it('set: the change in spoken for is the difference', () => {
    const r = applyAllocationChange(project(), { type: 'set', allocationId: 'a1', qty: 0.25 })
    expect(r?.delta).toBe(-0.75)
    expect(r?.detail.components[0].allocations[0].qty).toBe(0.25)
  })

  it('remove: the item goes back to Still needed', () => {
    const r = applyAllocationChange(project(), { type: 'remove', allocationId: 'a1' })
    expect(r?.delta).toBe(-1)
    expect(r?.detail.components[0].allocations).toEqual([])
    expect(r?.detail.progress).toEqual({ covered: 0, total: 2 })
  })

  it('unknown item or allocation → null', () => {
    expect(applyAllocationChange(project(), { type: 'add', componentId: 'nope', fabricId: 'red', qty: 1, tempId: 'new-1' })).toBeNull()
    expect(applyAllocationChange(project(), { type: 'remove', allocationId: 'nope' })).toBeNull()
  })

  it('leaves the original alone', () => {
    const p = project()
    applyAllocationChange(p, { type: 'set', allocationId: 'a1', qty: 2 })
    expect(p.components[0].allocations[0].qty).toBe(1)
  })
})

describe('adjustFabric', () => {
  it('more set aside: less free, short when it passes what she has, the project named', () => {
    const f = adjustFabric(fabric('red', 0.75, 0.5, ['Runner']), 0.5, 'Lap quilt', true)
    expect(f.spokenFor).toBe(1)
    expect(f.available).toBe(-0.25)
    expect(f.overCommitted).toBe(true)
    expect(f.projectNames).toEqual(['Lap quilt', 'Runner'])
  })

  it('all of it put back: the project name goes', () => {
    const f = adjustFabric(fabric('navy', 3, 1, ['Lap quilt']), -1, 'Lap quilt', false)
    expect(f).toMatchObject({ spokenFor: 0, available: 3, overCommitted: false, projectNames: [] })
  })

  it('never below 0 spoken for', () => {
    expect(adjustFabric(fabric('navy', 3, 0.5), -1, 'Lap quilt', false).spokenFor).toBe(0)
  })
})

describe('optimisticChange', () => {
  it('a fabric new to the project joins its list and the stash list both change', () => {
    const stash = [fabric('navy', 3, 1, ['Lap quilt']), fabric('red', 0.75, 0.5, ['Runner'])]
    const r = optimisticChange(project(), stash, { type: 'add', componentId: 'c2', fabricId: 'red', qty: 0.5, tempId: 'new-1' })
    expect(r?.detail.fabrics.map((f) => f.id)).toEqual(['navy', 'red'])
    expect(r?.detail.fabrics[1]).toMatchObject({ spokenFor: 1, overCommitted: true })
    expect(r?.fabrics?.[1]).toMatchObject({ spokenFor: 1, available: -0.25, projectNames: ['Lap quilt', 'Runner'] })
    expect(r?.fabrics?.[0]).toBe(stash[0])
  })

  it('putting a fabric back drops it from the project’s list', () => {
    const stash = [fabric('navy', 3, 1, ['Lap quilt'])]
    const r = optimisticChange(project(), stash, { type: 'remove', allocationId: 'a1' })
    expect(r?.detail.fabrics).toEqual([])
    expect(r?.fabrics?.[0]).toMatchObject({ spokenFor: 0, projectNames: [] })
  })

  it('works without a stash list in the cache', () => {
    const r = optimisticChange(project(), undefined, { type: 'set', allocationId: 'a1', qty: 2 })
    expect(r?.fabrics).toBeUndefined()
    expect(r?.detail.fabrics[0].spokenFor).toBe(2)
  })
})

describe('usesFabric / isTempId', () => {
  it('tells whether the project has the fabric, and which ids are not saved yet', () => {
    expect(usesFabric(project(), 'navy')).toBe(true)
    expect(usesFabric(project(), 'red')).toBe(false)
    expect(isTempId('new-abc')).toBe(true)
    expect(isTempId('a1')).toBe(false)
  })
})

describe('newerDetail', () => {
  const at = (updatedAt: string): ProjectDetail => ({ ...project(), updatedAt })

  it('takes the answer when nothing is cached or the answer is newer or the same age', () => {
    const answer = at('2026-12-01T10:00:01.000Z')
    expect(newerDetail(undefined, answer)).toBe(answer)
    expect(newerDetail(at('2026-12-01T10:00:00.000Z'), answer)).toBe(answer)
    expect(newerDetail(at('2026-12-01T10:00:01.000Z'), answer)).toBe(answer)
  })

  it('keeps the cached copy when a late answer is older', () => {
    const current = at('2026-12-01T10:00:02.000Z')
    expect(newerDetail(current, at('2026-12-01T10:00:01.000Z'))).toBe(current)
  })
})
