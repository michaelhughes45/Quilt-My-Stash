import { describe, expect, it } from 'vitest'
import type { Fabric } from '../types/fabrics'
import {
  DEFAULT_FABRIC_SORT,
  FABRIC_SORTS,
  type FabricSortKey,
  firstDir,
  nextSortForColumn,
  readFabricSort,
  sortFabrics,
  writeFabricSort,
} from './sortFabrics'

function fabric(id: string, over: Partial<Fabric>): Fabric {
  return {
    id,
    kind: 'yardage',
    precutType: null,
    name: id,
    fabricType: null,
    qty: 1,
    collection: null,
    maker: null,
    notes: null,
    dateAdded: '2026-01-01',
    categories: [],
    spokenFor: 0,
    projectNames: [],
    available: 1,
    overCommitted: false,
    updatedAt: '2026-01-01T00:00:00Z',
    ...over,
  }
}

const ids = (list: Fabric[]) => list.map((f) => f.id)

const A = fabric('a', {
  name: 'Navy flannel',
  fabricType: 'Flannel',
  qty: 3,
  spokenFor: 1,
  available: 2,
  dateAdded: '2026-03-01',
  collection: 'Cozy',
  maker: 'Kaufman',
})
const B = fabric('b', {
  kind: 'precut',
  precutType: 'Jelly Roll',
  name: null,
  collection: 'Bloom',
  qty: 2,
  spokenFor: 3,
  available: -1,
  dateAdded: '2026-05-01',
  maker: 'Moda',
})
const C = fabric('c', {
  kind: 'precut',
  precutType: 'Charm Pack',
  name: null,
  collection: 'Laguna',
  qty: 4,
  spokenFor: 0,
  available: 4,
  dateAdded: '2026-01-15',
})
const D = fabric('d', {
  name: 'backing 108',
  fabricType: 'Cotton',
  qty: 10,
  spokenFor: 0.5,
  available: 9.5,
  dateAdded: '2026-02-01',
  maker: 'Andover',
})
const all = [A, B, C, D]

describe('sortFabrics', () => {
  const cases: [FabricSortKey, string[]][] = [
    ['added', ['c', 'd', 'a', 'b']],
    ['name', ['d', 'b', 'c', 'a']],
    ['qty', ['b', 'a', 'c', 'd']],
    ['spoken', ['c', 'd', 'a', 'b']],
    ['avail', ['b', 'a', 'c', 'd']],
  ]
  for (const [key, asc] of cases) {
    it(`${key}, ascending and descending`, () => {
      expect(ids(sortFabrics(all, { sort: key, dir: 'asc' }))).toEqual(asc)
      // No ties here, so descending is the exact reverse.
      expect(ids(sortFabrics(all, { sort: key, dir: 'desc' }))).toEqual([...asc].reverse())
    })
  }

  it('kind: precuts first grouped by precut type, then yardage by fabric type', () => {
    expect(ids(sortFabrics(all, { sort: 'kind', dir: 'asc' }))).toEqual(['c', 'b', 'd', 'a'])
    expect(ids(sortFabrics(all, { sort: 'kind', dir: 'desc' }))).toEqual(['a', 'd', 'b', 'c'])
  })

  it('kind: the same group sorts by name', () => {
    const x = fabric('x', { kind: 'precut', precutType: 'Charm Pack', collection: 'Zinnia' })
    const y = fabric('y', { kind: 'precut', precutType: 'Charm Pack', collection: 'Aster' })
    expect(ids(sortFabrics([x, y], { sort: 'kind', dir: 'asc' }))).toEqual(['y', 'x'])
  })

  it('collection and maker: blanks last in both directions', () => {
    expect(ids(sortFabrics(all, { sort: 'collection', dir: 'asc' }))).toEqual(['b', 'a', 'c', 'd'])
    expect(ids(sortFabrics(all, { sort: 'collection', dir: 'desc' }))).toEqual(['c', 'a', 'b', 'd'])
    expect(ids(sortFabrics(all, { sort: 'maker', dir: 'asc' }))).toEqual(['d', 'a', 'b', 'c'])
    expect(ids(sortFabrics(all, { sort: 'maker', dir: 'desc' }))).toEqual(['b', 'a', 'd', 'c'])
  })

  it('ignores capitals and sorts numbers in names naturally', () => {
    const list = [fabric('1', { name: 'Pink 10' }), fabric('2', { name: 'pink 9' }), fabric('3', { name: 'Apple' })]
    expect(ids(sortFabrics(list, { sort: 'name', dir: 'asc' }))).toEqual(['3', '2', '1'])
  })

  it('ties keep the order they came in, both directions, every key', () => {
    const list = ['p', 'q', 'r', 's'].map((id) => fabric(id, { qty: 2, name: 'Same' }))
    for (const key of Object.keys(FABRIC_SORTS) as FabricSortKey[]) {
      expect(ids(sortFabrics(list, { sort: key, dir: 'asc' }))).toEqual(['p', 'q', 'r', 's'])
      expect(ids(sortFabrics(list, { sort: key, dir: 'desc' }))).toEqual(['p', 'q', 'r', 's'])
    }
  })

  it('does not change the list it was given', () => {
    const list = [...all]
    sortFabrics(list, { sort: 'name', dir: 'asc' })
    expect(list).toEqual(all)
  })
})

describe('sort in the URL', () => {
  it('reads the default when empty or unknown', () => {
    expect(readFabricSort(new URLSearchParams())).toEqual(DEFAULT_FABRIC_SORT)
    expect(readFabricSort(new URLSearchParams('sort=price&dir=asc'))).toEqual(DEFAULT_FABRIC_SORT)
    expect(readFabricSort(new URLSearchParams('sort=toString'))).toEqual(DEFAULT_FABRIC_SORT)
  })

  it('reads sort and dir; a missing or bad dir uses the column first direction', () => {
    expect(readFabricSort(new URLSearchParams('sort=kind&dir=desc'))).toEqual({ sort: 'kind', dir: 'desc' })
    expect(readFabricSort(new URLSearchParams('sort=kind'))).toEqual({ sort: 'kind', dir: 'asc' })
    expect(readFabricSort(new URLSearchParams('sort=qty&dir=up'))).toEqual({ sort: 'qty', dir: 'desc' })
  })

  it('writes, keeps other params, and drops the default', () => {
    const params = new URLSearchParams('q=navy')
    expect(writeFabricSort(params, { sort: 'kind', dir: 'asc' }).toString()).toBe('q=navy&sort=kind&dir=asc')
    expect(writeFabricSort(new URLSearchParams('q=navy&sort=kind&dir=asc'), DEFAULT_FABRIC_SORT).toString()).toBe(
      'q=navy',
    )
    expect(params.toString()).toBe('q=navy')
  })
})

describe('column headers', () => {
  it('first direction: amounts and dates biggest first, words A to Z', () => {
    expect(firstDir('qty')).toBe('desc')
    expect(firstDir('added')).toBe('desc')
    expect(firstDir('name')).toBe('asc')
    expect(firstDir('kind')).toBe('asc')
  })

  it('the same column flips; a new column starts in its first direction', () => {
    expect(nextSortForColumn({ sort: 'name', dir: 'asc' }, 'name')).toEqual({ sort: 'name', dir: 'desc' })
    expect(nextSortForColumn({ sort: 'name', dir: 'asc' }, 'spoken')).toEqual({ sort: 'spoken', dir: 'desc' })
    expect(nextSortForColumn({ sort: 'qty', dir: 'desc' }, 'collection')).toEqual({ sort: 'collection', dir: 'asc' })
  })
})
