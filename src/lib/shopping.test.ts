import { describe, expect, it } from 'vitest'
import type { Fabric } from '../types/fabrics'
import type { Project, ProjectComponent } from '../types/projects'
import { newFabricDraft } from './fabricDraft'
import {
  findTarget,
  listWords,
  shoppingDraft,
  shoppingList,
  shoppingSetAsideQty,
  shoppingSubtitle,
  shoppingTarget,
  shortFabrics,
  sizeHint,
  sizeWidth,
  targetWords,
} from './shopping'
import { swatchForId } from './swatches'

const P1 = '11111111-1111-4111-8111-111111111111'
const C1 = '22222222-2222-4222-8222-222222222222'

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
    allocations: assigned.map((qty, i) => ({ id: `a${n}-${i}`, fabricId: `f${n}-${i}`, qty, qtyDeducted: null, fabricSnapshot: null })),
    ...rest,
  }
}

function project(partial: Partial<Project> = {}): Project {
  return {
    id: 'p1',
    name: 'Sunrise Lap Quilt',
    type: 'quilt',
    status: 'in_progress',
    finishedSize: '60" x 72"',
    blockSize: null,
    dateStarted: null,
    dateFinished: null,
    components: [],
    progress: { covered: 0, total: 0 },
    stillNeedLabels: [],
    noteText: '',
    mainImageId: null,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
    ...partial,
  }
}

function fabric(partial: Partial<Fabric> = {}): Fabric {
  const qty = partial.qty ?? 2
  const spokenFor = partial.spokenFor ?? 0
  return {
    id: 'f1',
    kind: 'yardage',
    precutType: null,
    name: 'Red gingham',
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

describe('shoppingList', () => {
  it('leaves out finished projects and projects with everything covered', () => {
    const list = shoppingList(
      [
        project({ id: 'done', status: 'finished', components: [item()] }),
        project({ id: 'ready', components: [item({ assigned: [2] })] }),
        project({ id: 'planned', status: 'planned', components: [item()] }),
      ],
      [],
    )
    expect(list.groups.map((g) => g.project.id)).toEqual(['planned'])
    expect(list.count).toBe(1)
  })

  it('shows only what is still missing of a partly covered item', () => {
    const list = shoppingList([project({ components: [item({ qtyNeeded: 2, assigned: [0.5, 0.75] })] })], [])
    expect(list.groups[0].items[0]).toMatchObject({ label: 'Backing', amount: '¾ yd' })
  })

  it('lists items with no amount set, without an amount', () => {
    const list = shoppingList([project({ components: [item({ component: 'binding', qtyNeeded: null })] })], [])
    expect(list.groups[0].items[0]).toMatchObject({ label: 'Binding', amount: null })
  })

  it('shows a project whose items all have no amount', () => {
    const list = shoppingList([project({ components: [item({ qtyNeeded: null }), item({ component: 'binding', qtyNeeded: null })] })], [])
    expect(list.groups[0].items.map((i) => i.amount)).toEqual([null, null])
  })

  it('treats a remainder too small to show as covered (three thirds)', () => {
    const list = shoppingList([project({ components: [item({ qtyNeeded: 1, assigned: [0.333, 0.333, 0.333] })] })], [])
    expect(list.groups).toEqual([])
  })

  it('keeps the items in order and says amounts in their own unit', () => {
    const list = shoppingList(
      [
        project({
          type: 'bag',
          components: [
            item({ component: 'zipper', unit: 'each', qtyNeeded: 1, sortOrder: 9 }),
            item({ component: 'precut_yardage', unit: 'precuts', qtyNeeded: 2, sortOrder: 1 }),
            item({ component: 'other', label: 'Handles', unit: 'each', qtyNeeded: 2, sortOrder: 5 }),
          ],
        }),
      ],
      [],
    )
    expect(list.groups[0].items.map((i) => `${i.label}: ${i.amount}`)).toEqual([
      'Precut / yardage: 2 precuts',
      'Handles: 2 handles',
      'Zipper: 1 zipper',
    ])
  })

  it('shows the fabric already set aside as "Goes with", background first, up to 6', () => {
    const components = [
      item({ component: 'precut_yardage', unit: 'precuts', qtyNeeded: 9, assigned: [1, 1, 1, 1, 1] }),
      item({ component: 'background', assigned: [1] }),
      item({ component: 'batting', assigned: [1] }),
      item({ component: 'border', assigned: [0.5] }),
    ]
    const [group] = shoppingList([project({ components })], []).groups
    const bg = components[1].allocations[0].fabricId!
    expect(group.goesWith).toHaveLength(6)
    expect(group.goesWith[0]).toEqual(swatchForId(bg))
  })

  it('adds the short fabrics to the count', () => {
    const list = shoppingList([project({ components: [item()] })], [fabric({ qty: 0.75, spokenFor: 1 })])
    expect(list.short).toHaveLength(1)
    expect(list.count).toBe(2)
  })
})

describe('shortFabrics', () => {
  it('lists only fabric spoken for more than she has, with how much more', () => {
    const short = shortFabrics([
      fabric({ id: 'a', qty: 0.75, spokenFor: 1, projectNames: ['Table Runner', 'Christmas Pillow'] }),
      fabric({ id: 'b', qty: 1, spokenFor: 1 }),
      fabric({ id: 'c', qty: 3, spokenFor: 1 }),
    ])
    expect(short).toEqual([
      { fabricId: 'a', label: 'Red gingham', more: '¼ yd more', setAsideFor: 'Set aside for Table Runner and Christmas Pillow' },
    ])
  })

  it('starts at a shortage that shows as more than 0 (1/16)', () => {
    expect(shortFabrics([fabric({ qty: 1, spokenFor: 1.0624 })])).toEqual([])
    expect(shortFabrics([fabric({ qty: 1, spokenFor: 1.0625 })])[0].more).toBe('⅛ yd more')
  })

  it('counts precuts in packs and ignores a thirds remainder', () => {
    const short = shortFabrics([
      fabric({ id: 'a', kind: 'precut', precutType: 'Charm Pack', collection: 'Laguna Sunrise', qty: 1, spokenFor: 3 }),
      fabric({ id: 'b', qty: 0.999, spokenFor: 1 }),
    ])
    expect(short.map((s) => `${s.label}: ${s.more}`)).toEqual(['Charm Pack – Laguna Sunrise: 2 packs more'])
  })
})

describe('sizeHint', () => {
  const quilt = { type: 'quilt' as const, finishedSize: '60" x 72"' }
  it('says what size to buy for backing, binding and batting', () => {
    expect(sizeHint({ component: 'backing' }, quilt)).toBe('For a 60" x 72" quilt. Wide backing saves piecing.')
    expect(sizeHint({ component: 'binding' }, quilt)).toBe('To bind a 60" x 72" quilt.')
    expect(sizeHint({ component: 'batting' }, quilt)).toBe('To fit 60" x 72".')
    expect(sizeHint({ component: 'border' }, quilt)).toBeNull()
  })

  it('only suggests wide backing when wider than 42"', () => {
    expect(sizeHint({ component: 'backing' }, { type: 'pillow', finishedSize: '18" x 18"' })).toBe('For an 18" x 18" pillow.')
    expect(sizeHint({ component: 'backing' }, { type: 'runner', finishedSize: '42 x 14' })).toBe('For a 42 x 14 table runner.')
    expect(sizeHint({ component: 'backing' }, { type: 'other', finishedSize: 'Queen' })).toBe('For a Queen project.')
  })

  it('reads free text sizes without failing', () => {
    expect(sizeHint({ component: 'backing' }, { type: 'quilt', finishedSize: 'Twin' })).toBe('For a Twin quilt.')
    expect(sizeHint({ component: 'backing' }, { type: 'runner', finishedSize: '14 x 60' })).toBe('For a 14 x 60 table runner.')
  })

  it('has no hint without a size', () => {
    expect(sizeHint({ component: 'backing' }, { type: 'quilt', finishedSize: '  ' })).toBeNull()
  })

  it('reads the first number of the size', () => {
    expect(sizeWidth('60" x 72"')).toBe(60)
    expect(sizeWidth('about 40.5 wide')).toBe(40.5)
    expect(sizeWidth('Queen')).toBeNull()
  })
})

describe('words', () => {
  it('joins names', () => {
    expect(listWords([])).toBe('')
    expect(listWords(['A'])).toBe('A')
    expect(listWords(['A', 'B', 'C'])).toBe('A, B and C')
  })

  it('counts the things to pick up', () => {
    expect(shoppingSubtitle(1)).toBe('1 thing to pick up for your planned and in-progress projects.')
    expect(shoppingSubtitle(6)).toBe('6 things to pick up for your planned and in-progress projects.')
    expect(shoppingSubtitle(0)).toBe('Everything your planned and in-progress projects still need.')
  })

  it('names the item', () => {
    expect(targetWords(project(), item())).toBe('backing in Sunrise Lap Quilt')
  })
})

describe('shoppingTarget and findTarget', () => {
  it('reads the item from router state, refusing anything odd', () => {
    expect(shoppingTarget({ shoppingFor: { projectId: P1, componentId: C1 } })).toEqual({ projectId: P1, componentId: C1 })
    expect(shoppingTarget(null)).toBeNull()
    expect(shoppingTarget({ shoppingFor: { projectId: 'x', componentId: C1 } })).toBeNull()
    expect(shoppingTarget({ stashSearch: '?q=a' })).toBeNull()
  })

  it('finds the item only on an unfinished project', () => {
    const c = item({ id: C1 })
    const target = { projectId: P1, componentId: C1 }
    expect(findTarget([project({ id: P1, components: [c] })], target)?.component).toBe(c)
    expect(findTarget([project({ id: P1, status: 'finished', components: [c] })], target)).toBeNull()
    expect(findTarget([project({ id: P1 })], target)).toBeNull()
    expect(findTarget(undefined, target)).toBeNull()
  })
})

describe('shoppingDraft', () => {
  const base = newFabricDraft('2026-12-02')

  it('fills in yardage for the item with the missing amount', () => {
    const d = shoppingDraft(base, project(), item({ qtyNeeded: 2, assigned: [0.5] }))
    expect(d).toMatchObject({ kind: 'yardage', name: 'Backing for Sunrise Lap Quilt', qtyText: '1 ½', fabricType: '', dateAdded: '2026-12-02' })
  })

  it('marks batting and leaves a blank amount when none is set', () => {
    const d = shoppingDraft(base, project(), item({ component: 'batting', qtyNeeded: null }))
    expect(d).toMatchObject({ kind: 'yardage', name: 'Batting for Sunrise Lap Quilt', fabricType: 'Batting', qtyText: '' })
  })

  it('fills in yardage for an item counted one by one, like the prototype', () => {
    expect(shoppingDraft(base, project(), item({ component: 'zipper', unit: 'each', qtyNeeded: 1 }))).toMatchObject({
      kind: 'yardage',
      name: 'Zipper for Sunrise Lap Quilt',
      qtyText: '1',
    })
  })

  it('makes a precut for an item counted in precuts, in whole packs', () => {
    expect(shoppingDraft(base, project(), item({ component: 'precut_yardage', unit: 'precuts', qtyNeeded: 2.5 }))).toMatchObject({
      kind: 'precut',
      qtyText: '3',
    })
    expect(shoppingDraft(base, project(), item({ component: 'precut_yardage', unit: 'precuts', qtyNeeded: null })).qtyText).toBe('1')
  })
})

describe('shoppingSetAsideQty', () => {
  it('sets aside what is still needed, no more than she bought', () => {
    expect(shoppingSetAsideQty({ kind: 'yardage', qty: 3 }, item({ qtyNeeded: 2, assigned: [0.5] }))).toBe(1.5)
    expect(shoppingSetAsideQty({ kind: 'yardage', qty: 1 }, item({ qtyNeeded: 2 }))).toBe(1)
  })

  it('sets all of it aside when the item has no amount', () => {
    expect(shoppingSetAsideQty({ kind: 'yardage', qty: 2.25 }, item({ qtyNeeded: null }))).toBe(2.25)
  })

  it('sets nothing aside when the item got its fabric meanwhile', () => {
    expect(shoppingSetAsideQty({ kind: 'yardage', qty: 5 }, item({ qtyNeeded: 2, assigned: [2] }))).toBe(0)
    expect(shoppingSetAsideQty({ kind: 'precut', qty: 3 }, item({ unit: 'precuts', qtyNeeded: 1, assigned: [1] }))).toBe(0)
  })

  it('sets precuts aside in whole packs', () => {
    expect(shoppingSetAsideQty({ kind: 'precut', qty: 4 }, item({ unit: 'precuts', qtyNeeded: 1.5 }))).toBe(2)
    expect(shoppingSetAsideQty({ kind: 'precut', qty: 1 }, item({ unit: 'yards', qtyNeeded: 0.5 }))).toBe(1)
  })
})
