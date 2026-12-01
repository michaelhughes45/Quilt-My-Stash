// Sorting, search and filters for the stash (PLAN.md "Search, filter & sort"). Everything runs in
// the browser on the list the API sent, and lives in the URL so Back and saved shortcuts work.

import type { Fabric, FabricKind } from '../types/fabrics'
import { formatDay, isDateStr } from './dates'
import { fabricKicker, fabricTitle } from './fabricText'
import { formatQty, isPositive, parseQty, QTY_EPSILON } from './fractions'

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

// ---------------------------------------------------------------------------------------------
// Search and filters

export type HowMuch = 'free' | 'short'
export type UsedIn = 'yes' | 'no'

export interface FabricFilters {
  /** Search words; every word must appear somewhere on the fabric. */
  q: string
  kind: FabricKind | null
  precutType: string | null
  /** Category names, matched in any capitals. A fabric in any one of them matches. */
  cats: string[]
  maker: string | null
  /** Has at least / at most this much (packs for precuts, yards for yardage). */
  qtyMin: number | null
  qtyMax: number | null
  amount: HowMuch | null
  used: UsedIn | null
  /** Date added from / to, `YYYY-MM-DD`, both days included. */
  from: string | null
  to: string | null
}

export const NO_FABRIC_FILTERS: FabricFilters = {
  q: '',
  kind: null,
  precutType: null,
  cats: [],
  maker: null,
  qtyMin: null,
  qtyMax: null,
  amount: null,
  used: null,
  from: null,
  to: null,
}

/** The URL names the filters use. `sort` and `dir` belong to `writeFabricSort`. */
const FILTER_PARAMS = ['q', 'kind', 'type', 'cat', 'maker', 'min', 'max', 'amount', 'used', 'from', 'to'] as const

const MAX_SEARCH = 100
const MAX_WORD_FILTER = 60
const MAX_CATS = 20

const lower = (s: string) => s.toLocaleLowerCase('en-US')

function wordParam(params: URLSearchParams, name: string): string | null {
  const v = params.get(name)?.trim()
  return v && v.length <= MAX_WORD_FILTER ? v : null
}

function qtyParam(params: URLSearchParams, name: string): number | null {
  const v = params.get(name)
  return v === null ? null : parseQty(v)
}

function oneOf<T extends string>(value: string | null, allowed: readonly T[]): T | null {
  return allowed.find((a) => a === value) ?? null
}

function catsParam(params: URLSearchParams): string[] {
  const cats: string[] = []
  for (const raw of params.getAll('cat')) {
    const name = raw.trim()
    if (!name || name.length > MAX_WORD_FILTER || cats.some((c) => lower(c) === lower(name))) continue
    if (cats.length < MAX_CATS) cats.push(name)
  }
  return cats
}

/** Read the filters from the URL. Anything it can't use is left out, never an error. */
export function fabricFiltersFromParams(params: URLSearchParams): FabricFilters {
  const from = params.get('from')
  const to = params.get('to')
  return {
    q: (params.get('q') ?? '').slice(0, MAX_SEARCH),
    kind: oneOf(params.get('kind'), ['precut', 'yardage'] as const),
    precutType: wordParam(params, 'type'),
    cats: catsParam(params),
    maker: wordParam(params, 'maker'),
    qtyMin: qtyParam(params, 'min'),
    qtyMax: qtyParam(params, 'max'),
    amount: oneOf(params.get('amount'), ['free', 'short'] as const),
    used: oneOf(params.get('used'), ['yes', 'no'] as const),
    from: isDateStr(from) ? from : null,
    to: isDateStr(to) ? to : null,
  }
}

/**
 * Write the filters into a copy of `base`, keeping its other params (the sort). Empty filters
 * write nothing, so a plain stash is a plain `/stash`.
 */
export function fabricFiltersToParams(filters: FabricFilters, base: URLSearchParams = new URLSearchParams()): URLSearchParams {
  const next = new URLSearchParams(base)
  for (const name of FILTER_PARAMS) next.delete(name)
  const set = (name: string, value: string | number | null) => {
    if (value !== null && value !== '') next.set(name, String(value))
  }
  set('q', filters.q.trim() ? filters.q : null)
  set('kind', filters.kind)
  set('type', filters.precutType)
  for (const c of filters.cats) next.append('cat', c)
  set('maker', filters.maker)
  set('min', filters.qtyMin)
  set('max', filters.qtyMax)
  set('amount', filters.amount)
  set('used', filters.used)
  set('from', filters.from)
  set('to', filters.to)
  return next
}

/** Everything the search looks through, in lower case. */
function searchText(f: Fabric): string {
  return lower(
    [f.name, f.precutType, f.fabricType, f.collection, f.maker, f.notes, ...f.categories.map((c) => c.name)]
      .filter(Boolean)
      .join('\n'),
  )
}

function searchWords(q: string): string[] {
  return lower(q).split(/\s+/).filter(Boolean)
}

const sameWord = (a: string | null, b: string) => a !== null && lower(a.trim()) === lower(b)

function matchesFilters(f: Fabric, filters: FabricFilters): boolean {
  if (filters.kind && f.kind !== filters.kind) return false
  if (filters.precutType && !sameWord(f.precutType, filters.precutType)) return false
  if (filters.maker && !sameWord(f.maker, filters.maker)) return false
  if (filters.cats.length && !filters.cats.some((c) => f.categories.some((fc) => sameWord(fc.name, c)))) return false
  if (filters.qtyMin !== null && f.qty < filters.qtyMin - QTY_EPSILON) return false
  if (filters.qtyMax !== null && f.qty > filters.qtyMax + QTY_EPSILON) return false
  if (filters.amount === 'free' && !isPositive(f.available)) return false
  if (filters.amount === 'short' && !f.overCommitted) return false
  if (filters.used === 'yes' && !f.projectNames.length) return false
  if (filters.used === 'no' && f.projectNames.length) return false
  if (filters.from && f.dateAdded < filters.from) return false
  if (filters.to && f.dateAdded > filters.to) return false
  return true
}

/** The fabric that matches the search and every filter, in the order it came. */
export function filterFabrics(fabrics: readonly Fabric[], filters: FabricFilters): Fabric[] {
  const words = searchWords(filters.q)
  return fabrics.filter((f) => {
    if (!matchesFilters(f, filters)) return false
    if (!words.length) return true
    const text = searchText(f)
    return words.every((w) => text.includes(w))
  })
}

/** One removable chip per active filter. The search has its own box, so it isn't one. */
export interface FilterChip {
  id: string
  label: string
}

const AMOUNT_WORDS: Record<HowMuch, string> = { free: 'Has some free', short: 'Short' }
const USED_WORDS: Record<UsedIn, string> = { yes: 'Used in a project', no: 'Not in any project' }

export function fabricFilterChips(filters: FabricFilters): FilterChip[] {
  const chips: FilterChip[] = []
  if (filters.kind) chips.push({ id: 'kind', label: filters.kind === 'precut' ? 'Precuts' : 'Yardage' })
  if (filters.precutType) chips.push({ id: 'precutType', label: filters.precutType })
  for (const c of filters.cats) chips.push({ id: `cat:${c}`, label: c })
  if (filters.maker) chips.push({ id: 'maker', label: filters.maker })
  if (filters.qtyMin !== null) chips.push({ id: 'qtyMin', label: `At least ${formatQty(filters.qtyMin)}` })
  if (filters.qtyMax !== null) chips.push({ id: 'qtyMax', label: `At most ${formatQty(filters.qtyMax)}` })
  if (filters.amount) chips.push({ id: 'amount', label: AMOUNT_WORDS[filters.amount] })
  if (filters.used) chips.push({ id: 'used', label: USED_WORDS[filters.used] })
  if (filters.from) chips.push({ id: 'from', label: `Added from ${formatDay(filters.from)}` })
  if (filters.to) chips.push({ id: 'to', label: `Added until ${formatDay(filters.to)}` })
  return chips
}

const SINGLE_CHIPS = ['kind', 'precutType', 'maker', 'qtyMin', 'qtyMax', 'amount', 'used', 'from', 'to'] as const

/** The filters without the chip she removed. */
export function removeFabricChip(filters: FabricFilters, id: string): FabricFilters {
  if (id.startsWith('cat:')) {
    const name = id.slice(4)
    return { ...filters, cats: filters.cats.filter((c) => c !== name) }
  }
  const key = oneOf(id, SINGLE_CHIPS)
  return key ? { ...filters, [key]: null } : filters
}

/** True when a category is one of the chosen ones, in any capitals. */
export function hasCategory(filters: FabricFilters, name: string): boolean {
  return filters.cats.some((c) => lower(c) === lower(name))
}

/** Add the category if it isn't chosen, take it away if it is. */
export function toggleCategory(filters: FabricFilters, name: string): FabricFilters {
  const cats = hasCategory(filters, name)
    ? filters.cats.filter((c) => lower(c) !== lower(name))
    : [...filters.cats, name].slice(0, MAX_CATS)
  return { ...filters, cats }
}

/** Any of the filters under "More filters" in the sheet, so it can start open. */
export function hasMoreFilters(f: FabricFilters): boolean {
  return Boolean(f.precutType || f.maker || f.amount || f.used || f.from || f.to || f.qtyMin !== null || f.qtyMax !== null)
}

/** The distinct non-blank values, one of each in any capitals, A to Z, for a dropdown ("Moda", "Ruby Star"). */
export function distinctValues<T>(items: readonly T[], pick: (item: T) => string | null): string[] {
  const seen = new Map<string, string>()
  for (const item of items) {
    const v = pick(item)?.trim()
    if (v && !seen.has(lower(v))) seen.set(lower(v), v)
  }
  return [...seen.values()].sort(collator.compare)
}
