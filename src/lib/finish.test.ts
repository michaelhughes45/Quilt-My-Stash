import { describe, expect, it } from 'vitest'
import { fabricLabel, fabricSnapshot } from './fabricText'
import { planFinish, previewLine, shortLines, type FinishFabric, type FinishProject, type OtherAllocation } from './finish'

const yardage = (id: string, name: string, qty: number): FinishFabric => ({
  id, kind: 'yardage', precutType: null, name, fabricType: 'Cotton', collection: null, maker: null, qty,
})
const precut = (id: string, precutType: string, collection: string | null, qty: number): FinishFabric => ({
  id, kind: 'precut', precutType, name: null, fabricType: null, collection, maker: null, qty,
})

let n = 0
const alloc = (fabricId: string | null, qty: number, qtyDeducted: number | null = null) => ({ id: `a${++n}`, fabricId, qty, qtyDeducted })

describe('PLAN.md Verification scenario', () => {
  // A 3 yd with 1 ½ to P1; B 1 Charm Pack with 1 to P1 and 1 to P2; C 2 yd with 5 to P1.
  const A = yardage('A', 'Navy flannel', 3)
  const B = precut('B', 'Charm Pack', 'Laguna Sunrise', 1)
  const C = yardage('C', 'Red gingham', 2)
  const p1: FinishProject = {
    components: [
      { component: 'precut_yardage', label: null, allocations: [{ id: 'b1', fabricId: 'B', qty: 1, qtyDeducted: null }] },
      { component: 'backing', label: null, allocations: [{ id: 'a1', fabricId: 'A', qty: 1.5, qtyDeducted: null }] },
      { component: 'binding', label: null, allocations: [{ id: 'c1', fabricId: 'C', qty: 5, qtyDeducted: null }] },
    ],
  }
  const others: OtherAllocation[] = [
    { id: 'b2', fabricId: 'B', projectId: 'P2', projectName: 'Table Runner', component: 'backing', label: null },
  ]
  const plan = planFinish(p1, [A, B, C], others)

  it('A goes down to 1 ½ and stays', () => {
    expect(plan.fabricUpdates).toEqual([{ id: 'A', qty: 1.5 }])
    expect(plan.steps.find((s) => s.allocationId === 'a1')).toMatchObject({ taken: 1.5, left: 1.5, qtyDeducted: 1.5, short: false })
  })

  it('B is used up and deleted, and P2’s allocation is removed', () => {
    expect(plan.deleteFabricIds).toContain('B')
    expect(plan.removeAllocations.map((o) => o.id)).toEqual(['b2'])
    expect(plan.touchProjectIds).toEqual(['P2'])
  })

  it('C only loses the 2 yd she has, and is deleted', () => {
    expect(plan.steps.find((s) => s.allocationId === 'c1')).toMatchObject({ taken: 2, left: 0, qtyDeducted: 2, short: true })
    expect(plan.deleteFabricIds).toEqual(['B', 'C'])
  })

  it('every allocation gets a snapshot name', () => {
    expect(plan.steps.map((s) => s.snapshot)).toEqual(['Charm Pack · Laguna Sunrise', 'Navy flannel', 'Red gingham'])
  })

  it('reports one sentence per line, in the prototype’s words', () => {
    expect(plan.report).toEqual([
      { tone: 'gone', text: "Used 1 pack of Charm Pack – Laguna Sunrise. All used up, so it's off your stash." },
      { tone: 'used', text: 'Used 1 ½ yd of Navy flannel. 1 ½ yd left.' },
      { tone: 'gone', text: "Used 2 yd of Red gingham. All used up, so it's off your stash." },
      { tone: 'moved', text: 'Charm Pack – Laguna Sunrise was also set aside for Table Runner (backing). That item is back on Still needed.' },
    ])
  })

  it('previews each step and names the short fabric', () => {
    expect(plan.steps.map(previewLine)).toEqual([
      { text: '1 pack of Charm Pack – Laguna Sunrise → used up, removed from stash', gone: true },
      { text: '1 ½ yd of Navy flannel → 1 ½ yd left', gone: false },
      { text: '2 yd of Red gingham → used up, removed from stash', gone: true },
    ])
    expect(shortLines(plan)).toEqual(['Red gingham: you only have 2 yd, so only that much comes out.'])
  })
})

describe('planFinish', () => {
  it('two items using the same fabric take in turn from what’s left', () => {
    const f = yardage('F', 'Navy flannel', 3)
    const plan = planFinish(
      {
        components: [
          { component: 'backing', label: null, allocations: [alloc('F', 2)] },
          { component: 'binding', label: null, allocations: [alloc('F', 2)] },
        ],
      },
      [f],
      [],
    )
    expect(plan.steps.map((s) => [s.taken, s.left, s.short])).toEqual([
      [2, 1, false],
      [1, 0, true],
    ])
    expect(plan.deleteFabricIds).toEqual(['F'])
    expect(plan.fabricUpdates).toEqual([])
    expect(plan.report.map((r) => r.text)).toEqual([
      'Used 2 yd of Navy flannel. 1 yd left.',
      "Used 1 yd of Navy flannel. All used up, so it's off your stash.",
    ])
    expect(shortLines(plan)).toEqual(['Navy flannel: you only have 3 yd, so only that much comes out.'])
  })

  it('never takes the stash below 0', () => {
    const plan = planFinish({ components: [{ component: 'backing', label: null, allocations: [alloc('F', 9)] }] }, [yardage('F', 'Muslin', 0.25)], [])
    expect(plan.steps[0]).toMatchObject({ taken: 0.25, left: 0 })
  })

  it('a fabric already at 0 is removed, with its own sentence', () => {
    const plan = planFinish({ components: [{ component: 'backing', label: null, allocations: [alloc('F', 1)] }] }, [yardage('F', 'Muslin', 0)], [])
    expect(plan.steps[0]).toMatchObject({ taken: 0, left: 0, qtyDeducted: 0 })
    expect(plan.deleteFabricIds).toEqual(['F'])
    expect(plan.report).toEqual([{ tone: 'gone', text: "There was none of Muslin left, so it's off your stash." }])
  })

  it('a remainder too small to show counts as used up (three ⅓ of 1 yd)', () => {
    const plan = planFinish(
      { components: [{ component: 'backing', label: null, allocations: [alloc('F', 0.333), alloc('F', 0.333), alloc('F', 0.333)] }] },
      [yardage('F', 'Muslin', 1)],
      [],
    )
    expect(plan.steps.at(-1)).toMatchObject({ left: 0 })
    expect(plan.deleteFabricIds).toEqual(['F'])
  })

  it('a fabric with some left keeps its other projects’ allocations', () => {
    const others: OtherAllocation[] = [{ id: 'o1', fabricId: 'F', projectId: 'P2', projectName: 'Runner', component: 'binding', label: null }]
    const plan = planFinish({ components: [{ component: 'backing', label: null, allocations: [alloc('F', 1)] }] }, [yardage('F', 'Muslin', 3)], others)
    expect(plan.removeAllocations).toEqual([])
    expect(plan.touchProjectIds).toEqual([])
  })

  it('skips allocations whose fabric is gone, and fabrics it wasn’t given', () => {
    const plan = planFinish(
      { components: [{ component: 'backing', label: null, allocations: [alloc(null, 1, 1), alloc('missing', 1)] }] },
      [],
      [],
    )
    expect(plan.steps).toEqual([])
    expect(plan.report).toEqual([])
  })

  it('a re-finished project only takes what was added since the first finish', () => {
    const plan = planFinish(
      {
        components: [
          { component: 'backing', label: null, allocations: [alloc('F', 2, 2)] },
          { component: 'binding', label: null, allocations: [alloc('G', 1.5, 1)] },
        ],
      },
      [yardage('F', 'Muslin', 4), yardage('G', 'Red gingham', 2)],
      [],
    )
    expect(plan.steps).toHaveLength(1)
    expect(plan.steps[0]).toMatchObject({ taken: 0.5, left: 1.5, qtyDeducted: 1.5 })
    expect(plan.fabricUpdates).toEqual([{ id: 'G', qty: 1.5 }])
  })

  it('names "other" items by their own name and fat quarters in her words', () => {
    const fq = precut('Q', 'Fat Quarter', 'Woodland Friends', 4)
    const others: OtherAllocation[] = [{ id: 'o1', fabricId: 'Q', projectId: 'P2', projectName: 'Tote', component: 'other', label: 'Handles' }]
    const plan = planFinish({ components: [{ component: 'precut_yardage', label: null, allocations: [alloc('Q', 4)] }] }, [fq], others)
    expect(plan.report.map((r) => r.text)).toEqual([
      "Used 4 fat quarters of Fat Quarter – Woodland Friends. All used up, so it's off your stash.",
      'Fat Quarter – Woodland Friends was also set aside for Tote (handles). That item is back on Still needed.',
    ])
  })

  it('touches each other project once', () => {
    const others: OtherAllocation[] = [
      { id: 'o1', fabricId: 'F', projectId: 'P2', projectName: 'Runner', component: 'backing', label: null },
      { id: 'o2', fabricId: 'F', projectId: 'P2', projectName: 'Runner', component: 'binding', label: null },
    ]
    const plan = planFinish({ components: [{ component: 'backing', label: null, allocations: [alloc('F', 1)] }] }, [yardage('F', 'Muslin', 1)], others)
    expect(plan.touchProjectIds).toEqual(['P2'])
    expect(plan.report.filter((r) => r.tone === 'moved')).toHaveLength(2)
  })

  it('nothing set aside: nothing changes', () => {
    const plan = planFinish({ components: [{ component: 'backing', label: null, allocations: [] }] }, [], [])
    expect(plan).toEqual({ steps: [], fabricUpdates: [], deleteFabricIds: [], removeAllocations: [], touchProjectIds: [], report: [] })
  })
})

describe('fabric labels', () => {
  it('precut type and collection, or just the type; yardage by its name', () => {
    expect(fabricLabel(precut('x', 'Charm Pack', 'Laguna Sunrise', 1))).toBe('Charm Pack – Laguna Sunrise')
    expect(fabricSnapshot(precut('x', 'Charm Pack', 'Laguna Sunrise', 1))).toBe('Charm Pack · Laguna Sunrise')
    expect(fabricSnapshot(precut('x', 'Jelly Roll', null, 1))).toBe('Jelly Roll')
    expect(fabricSnapshot(yardage('x', 'Navy flannel', 1))).toBe('Navy flannel')
  })
})
