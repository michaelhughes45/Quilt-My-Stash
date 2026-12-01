import { describe, expect, it } from 'vitest'
import type { Fabric } from '../types/fabrics'
import {
  DEFAULT_FABRIC_SORT,
  distinctValues,
  FABRIC_SORTS,
  type FabricFilters,
  fabricFilterChips,
  fabricFiltersFromParams,
  fabricFiltersToParams,
  type FabricSortKey,
  filterFabrics,
  firstDir,
  hasCategory,
  hasMoreFilters,
  NO_FABRIC_FILTERS,
  removeFabricChip,
  toggleCategory,
  nextSortForColumn,
  readFabricSort,
  sortFabrics,
  writeFabricSort,
} from './filters'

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

// --- search and filters -------------------------------------------------------------------

const cat = (name: string) => ({ id: `id-${name}`, name })
const P = fabric('p', {
  kind: 'precut',
  precutType: 'Charm Pack',
  name: null,
  collection: 'Laguna Sunrise',
  maker: 'Moda',
  qty: 3,
  available: 3,
  categories: [cat('Blues'), cat('Beach')],
  dateAdded: '2026-03-03',
})
const Y = fabric('y', {
  name: 'Navy flannel',
  fabricType: 'Flannel',
  qty: 1.5,
  spokenFor: 0.5,
  available: 1,
  projectNames: ['Lap quilt'],
  categories: [cat('Blues')],
  notes: 'Soft, for backing',
  dateAdded: '2026-05-10',
})
const S = fabric('s', {
  name: 'Red solid',
  qty: 0.75,
  spokenFor: 1,
  available: -0.25,
  overCommitted: true,
  projectNames: ['Runner', 'Pillow'],
  categories: [cat('Reds')],
  maker: 'Robert Kaufman',
  dateAdded: '2025-11-12',
})
const Z = fabric('z', {
  kind: 'precut',
  precutType: 'Jelly Roll',
  name: null,
  collection: 'Kona Brights',
  qty: 1,
  spokenFor: 1,
  available: 0,
  projectNames: ['Runner'],
  dateAdded: '2026-01-20',
})
const stash = [P, Y, S, Z]
const F = (over: Partial<FabricFilters>): FabricFilters => ({ ...NO_FABRIC_FILTERS, ...over })
const run = (over: Partial<FabricFilters>) => ids(filterFabrics(stash, F(over)))

describe('filterFabrics', () => {
  it('no filters keeps everything in its order', () => {
    expect(run({})).toEqual(['p', 'y', 's', 'z'])
  })

  it('category filter: a fabric in any chosen category, in any capitals', () => {
    expect(run({ cats: ['blues'] })).toEqual(['p', 'y'])
    expect(run({ cats: ['Beach', 'Reds'] })).toEqual(['p', 's'])
    expect(run({ cats: ['Greens'] })).toEqual([])
  })

  it('kind filter', () => {
    expect(run({ kind: 'precut' })).toEqual(['p', 'z'])
    expect(run({ kind: 'yardage' })).toEqual(['y', 's'])
  })

  it('qty at least 1 ½, typed as a fraction in the URL', () => {
    const filters = fabricFiltersFromParams(new URLSearchParams('min=1 1/2'))
    expect(filters.qtyMin).toBe(1.5)
    expect(ids(filterFabrics(stash, filters))).toEqual(['p', 'y'])
  })

  it('qty at most, and a range', () => {
    expect(run({ qtyMax: 1 })).toEqual(['s', 'z'])
    expect(run({ qtyMin: 1, qtyMax: 1.5 })).toEqual(['y', 'z'])
  })

  it('a text search that matches a category', () => {
    expect(run({ q: 'beach' })).toEqual(['p'])
    expect(run({ q: 'BLUES' })).toEqual(['p', 'y'])
  })

  it('search looks through name, precut type, fabric type, collection, maker and notes', () => {
    expect(run({ q: 'navy' })).toEqual(['y'])
    expect(run({ q: 'jelly' })).toEqual(['z'])
    expect(run({ q: 'flannel' })).toEqual(['y'])
    expect(run({ q: 'laguna' })).toEqual(['p'])
    expect(run({ q: 'kaufman' })).toEqual(['s'])
    expect(run({ q: 'backing' })).toEqual(['y'])
  })

  it('every search word must match, in any order; extra spaces are ignored', () => {
    expect(run({ q: '  moda   blues ' })).toEqual(['p'])
    expect(run({ q: 'moda flannel' })).toEqual([])
    expect(run({ q: '   ' })).toEqual(['p', 'y', 's', 'z'])
  })

  it('how much: has some free / short', () => {
    expect(run({ amount: 'free' })).toEqual(['p', 'y'])
    expect(run({ amount: 'short' })).toEqual(['s'])
  })

  it('used in a project / not in any project', () => {
    expect(run({ used: 'yes' })).toEqual(['y', 's', 'z'])
    expect(run({ used: 'no' })).toEqual(['p'])
  })

  it('precut type and maker, in any capitals', () => {
    expect(run({ precutType: 'charm pack' })).toEqual(['p'])
    expect(run({ maker: 'MODA' })).toEqual(['p'])
  })

  it('date added from–to, both days included', () => {
    expect(run({ from: '2026-01-20' })).toEqual(['p', 'y', 'z'])
    expect(run({ to: '2026-03-03' })).toEqual(['p', 's', 'z'])
    expect(run({ from: '2026-01-20', to: '2026-03-03' })).toEqual(['p', 'z'])
  })

  it('filters combine', () => {
    expect(run({ kind: 'yardage', cats: ['Blues'], used: 'yes' })).toEqual(['y'])
  })

  it('filtered, then sorted by date added', () => {
    const shown = sortFabrics(filterFabrics(stash, F({ used: 'yes' })), { sort: 'added', dir: 'desc' })
    expect(ids(shown)).toEqual(['y', 'z', 's'])
  })
})

describe('filters in the URL', () => {
  it('reads every filter', () => {
    const params = new URLSearchParams(
      'q=navy&kind=yardage&type=Jelly Roll&cat=Blues&cat=Reds&maker=Moda&min=½&max=3&amount=short&used=no&from=2026-01-01&to=2026-02-01',
    )
    expect(fabricFiltersFromParams(params)).toEqual({
      q: 'navy',
      kind: 'yardage',
      precutType: 'Jelly Roll',
      cats: ['Blues', 'Reds'],
      maker: 'Moda',
      qtyMin: 0.5,
      qtyMax: 3,
      amount: 'short',
      used: 'no',
      from: '2026-01-01',
      to: '2026-02-01',
    })
  })

  it('drops bad values instead of throwing', () => {
    const params = new URLSearchParams(
      `kind=fabric&min=lots&max=-2&amount=heaps&used=maybe&from=2026-02-30&to=yesterday&cat=&cat=blues&cat=BLUES&type=${'x'.repeat(61)}`,
    )
    expect(fabricFiltersFromParams(params)).toEqual({ ...NO_FABRIC_FILTERS, cats: ['blues'] })
  })

  it('an empty URL is no filters', () => {
    expect(fabricFiltersFromParams(new URLSearchParams())).toEqual(NO_FABRIC_FILTERS)
  })

  it('cuts a very long search and keeps at most 20 categories', () => {
    const many = Array.from({ length: 25 }, (_, i) => `cat=c${i}`).join('&')
    const filters = fabricFiltersFromParams(new URLSearchParams(`q=${'a'.repeat(300)}&${many}`))
    expect(filters.q).toHaveLength(100)
    expect(filters.cats).toHaveLength(20)
  })

  it('round-trips, keeping the sort and writing nothing for no filters', () => {
    const filters = F({ q: 'navy blue', kind: 'precut', cats: ['Blues', 'Beach'], qtyMin: 1.5, used: 'yes', from: '2026-01-01' })
    const params = fabricFiltersToParams(filters, new URLSearchParams('sort=name&dir=asc&kind=yardage'))
    expect(params.get('sort')).toBe('name')
    expect(params.getAll('cat')).toEqual(['Blues', 'Beach'])
    expect(fabricFiltersFromParams(params)).toEqual(filters)
    expect(fabricFiltersToParams(NO_FABRIC_FILTERS, new URLSearchParams('sort=name&dir=asc&q=x')).toString()).toBe(
      'sort=name&dir=asc',
    )
  })

  it('a search of only spaces writes nothing', () => {
    expect(fabricFiltersToParams(F({ q: '   ' })).toString()).toBe('')
  })
})

describe('filter chips', () => {
  it('one chip per filter, in her words', () => {
    const filters = F({
      q: 'navy',
      kind: 'precut',
      precutType: 'Charm Pack',
      cats: ['Blues'],
      maker: 'Moda',
      qtyMin: 1.5,
      qtyMax: 3,
      amount: 'free',
      used: 'no',
      from: '2025-11-12',
      to: '2025-12-01',
    })
    expect(fabricFilterChips(filters).map((c) => c.label)).toEqual([
      'Precuts',
      'Charm Pack',
      'Blues',
      'Moda',
      'At least 1 ½',
      'At most 3',
      'Has some free',
      'Not in any project',
      'Added from Nov 12, 2025',
      'Added until Dec 1, 2025',
    ])
  })

  it('no chips without filters (the search is not a chip)', () => {
    expect(fabricFilterChips(F({ q: 'navy' }))).toEqual([])
  })

  it('removing a chip removes only that filter', () => {
    const filters = F({ kind: 'yardage', cats: ['Blues', 'Reds'], amount: 'short', q: 'navy' })
    expect(removeFabricChip(filters, 'cat:Blues')).toEqual({ ...filters, cats: ['Reds'] })
    expect(removeFabricChip(filters, 'kind')).toEqual({ ...filters, kind: null })
    expect(removeFabricChip(filters, 'amount')).toEqual({ ...filters, amount: null })
    expect(removeFabricChip(filters, 'q')).toEqual(filters)
    expect(removeFabricChip(filters, 'nonsense')).toEqual(filters)
  })
})

describe('filter helpers', () => {
  it('toggleCategory adds and removes in any capitals', () => {
    const on = toggleCategory(NO_FABRIC_FILTERS, 'Blues')
    expect(on.cats).toEqual(['Blues'])
    expect(hasCategory(on, 'BLUES')).toBe(true)
    expect(toggleCategory(on, 'blues').cats).toEqual([])
  })

  it('hasMoreFilters is only for the filters under "More filters"', () => {
    expect(hasMoreFilters(F({ kind: 'precut', cats: ['Blues'], q: 'x' }))).toBe(false)
    expect(hasMoreFilters(F({ qtyMin: 0 }))).toBe(true)
    expect(hasMoreFilters(F({ used: 'no' }))).toBe(true)
    expect(hasMoreFilters(F({ to: '2026-01-01' }))).toBe(true)
  })

  it('distinctValues: one of each in any capitals, A to Z, no blanks', () => {
    const extra = [fabric('m', { maker: 'moda' }), fabric('n', { maker: '  ' })]
    expect(distinctValues([...stash, ...extra], (f) => f.maker)).toEqual(['Moda', 'Robert Kaufman'])
  })
})
