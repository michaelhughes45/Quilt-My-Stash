import type { Fabric } from '../types/fabrics'
import { fabricKicker, fabricTitle } from './fabricText'

/** Sort options for the stash, in menu order, with the words she sees (prototype `STASH_SORTS`). */
export const FABRIC_SORTS = {
  added: 'Date added',
  name: 'Name',
  kind: 'Kind',
  collection: 'Collection',
  maker: 'Maker',
  qty: 'How much you have',
  spoken: 'Spoken for',
  avail: 'Free',
} as const

export type FabricSortKey = keyof typeof FABRIC_SORTS
export type SortDir = 'asc' | 'desc'
export interface FabricSort {
  sort: FabricSortKey
  dir: SortDir
}

export const DEFAULT_FABRIC_SORT: FabricSort = { sort: 'added', dir: 'desc' }

const BIGGEST_FIRST: ReadonlySet<FabricSortKey> = new Set(['added', 'qty', 'spoken', 'avail'])

/** Which way a column sorts first: newest and biggest first for dates and amounts, A to Z for words. */
export function firstDir(sort: FabricSortKey): SortDir {
  return BIGGEST_FIRST.has(sort) ? 'desc' : 'asc'
}

export function isFabricSortKey(value: unknown): value is FabricSortKey {
  return typeof value === 'string' && Object.hasOwn(FABRIC_SORTS, value)
}

/** Read `?sort=&dir=` from the URL. Anything unknown falls back to the default. */
export function readFabricSort(params: URLSearchParams): FabricSort {
  const sort = params.get('sort')
  if (!isFabricSortKey(sort)) return DEFAULT_FABRIC_SORT
  const dir = params.get('dir')
  return { sort, dir: dir === 'asc' || dir === 'desc' ? dir : firstDir(sort) }
}

/** Write the sort into the URL, leaving other params (search and filters, spec 12) alone. The default writes nothing. */
export function writeFabricSort(params: URLSearchParams, { sort, dir }: FabricSort): URLSearchParams {
  const next = new URLSearchParams(params)
  if (sort === DEFAULT_FABRIC_SORT.sort && dir === DEFAULT_FABRIC_SORT.dir) {
    next.delete('sort')
    next.delete('dir')
  } else {
    next.set('sort', sort)
    next.set('dir', dir)
  }
  return next
}

/** A column header tapped: the same column flips; a new column starts in its own first direction. */
export function nextSortForColumn(current: FabricSort, column: FabricSortKey): FabricSort {
  if (current.sort === column) return { sort: column, dir: current.dir === 'asc' ? 'desc' : 'asc' }
  return { sort: column, dir: firstDir(column) }
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

type Value = string | number | null

function valuesFor(f: Fabric, sort: FabricSortKey): Value[] {
  switch (sort) {
    case 'added':
      return [f.dateAdded]
    case 'name':
      return [fabricTitle(f)]
    case 'kind':
      // Precuts before yardage; precuts grouped by precut type, yardage by fabric type; then by name.
      return [f.kind, fabricKicker(f), fabricTitle(f)]
    case 'collection':
      return [f.collection?.trim() || null]
    case 'maker':
      return [f.maker?.trim() || null]
    case 'qty':
      return [f.qty]
    case 'spoken':
      return [f.spokenFor]
    case 'avail':
      return [f.available]
  }
}

function compareValues(a: Value[], b: Value[], factor: number): number {
  for (let i = 0; i < a.length; i++) {
    const x = a[i]
    const y = b[i]
    if (x === y) continue
    // Blanks always last, whichever way.
    if (x === null) return 1
    if (y === null) return -1
    const c = typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y))
    if (c !== 0) return factor * c
  }
  return 0
}

/**
 * The fabric in the chosen order, as a new array. Ties keep the order they came in (the API sends
 * newest first), in both directions.
 */
export function sortFabrics(fabrics: readonly Fabric[], { sort, dir }: FabricSort): Fabric[] {
  const factor = dir === 'asc' ? 1 : -1
  return fabrics
    .map((f) => ({ f, v: valuesFor(f, sort) }))
    .sort((x, y) => compareValues(x.v, y.v, factor))
    .map((k) => k.f)
}
