// Sorting, search and filters for the stash and the projects (PLAN.md "Search, filter & sort"). Everything runs in
// the browser on the list the API sent, and lives in the URL so Back and saved shortcuts work.

import type { Fabric, FabricKind } from '../types/fabrics'
import type { Project, ProjectStatus } from '../types/projects'
import { formatDay, isDateStr } from './dates'
import { fabricKicker, fabricTitle } from './fabricText'
import { formatQty, isPositive, parseQty, QTY_EPSILON } from './fractions'
import { isProjectType, PROJECT_TYPES, type ProjectType } from './projectTypes'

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
/** A sort key and its direction, for the stash or the projects. */
export interface SortChoice<K extends string> {
  sort: K
  dir: SortDir
}
export type FabricSort = SortChoice<FabricSortKey>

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

// ---------------------------------------------------------------------------------------------
// Projects (PLAN.md "Search, filter & sort" → Projects)

/** Sort options for the projects, in menu order (prototype `PROJ_SORTS`). */
export const PROJECT_SORTS = {
  updated: 'Last updated',
  name: 'Name',
  started: 'Date started',
  finished: 'Date finished',
  type: 'Type',
} as const

export type ProjectSortKey = keyof typeof PROJECT_SORTS
export type ProjectSort = SortChoice<ProjectSortKey>

export const DEFAULT_PROJECT_SORT: ProjectSort = { sort: 'updated', dir: 'desc' }

const PROJECT_WORD_SORTS: ReadonlySet<ProjectSortKey> = new Set(['name', 'type'])

/** Dates newest first, words A to Z. */
export function firstProjectDir(sort: ProjectSortKey): SortDir {
  return PROJECT_WORD_SORTS.has(sort) ? 'asc' : 'desc'
}

export function isProjectSortKey(value: unknown): value is ProjectSortKey {
  return typeof value === 'string' && Object.hasOwn(PROJECT_SORTS, value)
}

export function readProjectSort(params: URLSearchParams): ProjectSort {
  const sort = params.get('sort')
  if (!isProjectSortKey(sort)) return DEFAULT_PROJECT_SORT
  const dir = params.get('dir')
  return { sort, dir: dir === 'asc' || dir === 'desc' ? dir : firstProjectDir(sort) }
}

/** Write the sort into a copy of the params, keeping the view, search and filters. The default writes nothing. */
export function writeProjectSort(params: URLSearchParams, { sort, dir }: ProjectSort): URLSearchParams {
  const next = new URLSearchParams(params)
  if (sort === DEFAULT_PROJECT_SORT.sort && dir === DEFAULT_PROJECT_SORT.dir) {
    next.delete('sort')
    next.delete('dir')
  } else {
    next.set('sort', sort)
    next.set('dir', dir)
  }
  return next
}

function projectValues(p: Project, sort: ProjectSortKey): Value[] {
  switch (sort) {
    case 'updated':
      return [p.updatedAt]
    case 'name':
      return [p.name]
    case 'started':
      return [p.dateStarted]
    case 'finished':
      return [p.dateFinished]
    case 'type':
      return [PROJECT_TYPES[p.type].label, p.name]
  }
}

/**
 * The projects in the chosen order, as a new array. A project without that date goes last either
 * way; ties keep the order they came in.
 */
export function sortProjects(projects: readonly Project[], { sort, dir }: ProjectSort): Project[] {
  const factor = dir === 'asc' ? 1 : -1
  return projects
    .map((p) => ({ p, v: projectValues(p, sort) }))
    .sort((x, y) => compareValues(x.v, y.v, factor))
    .map((k) => k.p)
}

export type ProjectView = 'ongoing' | 'finished'
/** The statuses she can pick between in the Ongoing view. */
export type OngoingStatus = Exclude<ProjectStatus, 'finished'>

export interface ProjectFilters {
  /** Ongoing (planned + in progress) or Finished. */
  view: ProjectView
  q: string
  /** Ongoing view only. */
  status: OngoingStatus | null
  /** Ongoing view only: an item still needs fabric. */
  needsFabric: boolean
  type: ProjectType | null
  /** Date started from / to, `YYYY-MM-DD`, both days included. */
  startedFrom: string | null
  startedTo: string | null
  /** Finished view only. */
  finishedFrom: string | null
  finishedTo: string | null
}

export const NO_PROJECT_FILTERS: ProjectFilters = {
  view: 'ongoing',
  q: '',
  status: null,
  needsFabric: false,
  type: null,
  startedFrom: null,
  startedTo: null,
  finishedFrom: null,
  finishedTo: null,
}

/** The URL names the project view and filters use. `sort` and `dir` belong to `writeProjectSort`. */
const PROJECT_FILTER_PARAMS = ['view', 'q', 'status', 'need', 'type', 'sfrom', 'sto', 'ffrom', 'fto'] as const

function dateParam(params: URLSearchParams, name: string): string | null {
  const v = params.get(name)
  return isDateStr(v) ? v : null
}

/** Read the view and filters from the URL. Anything it can't use is left out, never an error. */
export function projectFiltersFromParams(params: URLSearchParams): ProjectFilters {
  const type = params.get('type')
  return {
    view: params.get('view') === 'finished' ? 'finished' : 'ongoing',
    q: (params.get('q') ?? '').slice(0, MAX_SEARCH),
    status: oneOf(params.get('status'), ['planned', 'in_progress'] as const),
    needsFabric: params.get('need') === 'yes',
    type: isProjectType(type) ? type : null,
    startedFrom: dateParam(params, 'sfrom'),
    startedTo: dateParam(params, 'sto'),
    finishedFrom: dateParam(params, 'ffrom'),
    finishedTo: dateParam(params, 'fto'),
  }
}

/** Write the view and filters into a copy of `base`, keeping the sort. Ongoing with no filters writes nothing. */
export function projectFiltersToParams(filters: ProjectFilters, base: URLSearchParams = new URLSearchParams()): URLSearchParams {
  const next = new URLSearchParams(base)
  for (const name of PROJECT_FILTER_PARAMS) next.delete(name)
  const set = (name: string, value: string | null) => {
    if (value) next.set(name, value)
  }
  set('view', filters.view === 'finished' ? 'finished' : null)
  set('q', filters.q.trim() ? filters.q : null)
  set('status', filters.status)
  set('need', filters.needsFabric ? 'yes' : null)
  set('type', filters.type)
  set('sfrom', filters.startedFrom)
  set('sto', filters.startedTo)
  set('ffrom', filters.finishedFrom)
  set('fto', filters.finishedTo)
  return next
}

/**
 * The filters that count in this view: status and "Still needs fabric" only while ongoing, the
 * finish dates only when finished. The others stay in the URL for when she switches back.
 */
export function activeProjectFilters(f: ProjectFilters): ProjectFilters {
  const ongoing = f.view === 'ongoing'
  return {
    ...f,
    status: ongoing ? f.status : null,
    needsFabric: ongoing && f.needsFabric,
    finishedFrom: ongoing ? null : f.finishedFrom,
    finishedTo: ongoing ? null : f.finishedTo,
  }
}

/** Whether the project belongs in the view: Ongoing is planned + in progress. */
export function isInView(p: Pick<Project, 'status'>, view: ProjectView): boolean {
  return (view === 'finished') === (p.status === 'finished')
}

/** Words a project can be found by: its name, its type, its notes and the fabric set aside for it. */
function projectSearchText(p: Project, fabricNames: ReadonlyMap<string, string>): string {
  const fabrics = p.components.flatMap((c) => c.allocations.map((a) => (a.fabricId && fabricNames.get(a.fabricId)) || a.fabricSnapshot))
  return lower([p.name, PROJECT_TYPES[p.type].label, p.noteText, ...fabrics].filter(Boolean).join('\n'))
}

/** A date inside from–to (both days included). With a range set, a missing date never matches. */
function inRange(date: string | null, from: string | null, to: string | null): boolean {
  if (!from && !to) return true
  if (!date) return false
  return (!from || date >= from) && (!to || date <= to)
}

function matchesProjectFilters(p: Project, f: ProjectFilters): boolean {
  if (!isInView(p, f.view)) return false
  if (f.status && p.status !== f.status) return false
  if (f.needsFabric && !p.stillNeedLabels.length) return false
  if (f.type && p.type !== f.type) return false
  if (!inRange(p.dateStarted, f.startedFrom, f.startedTo)) return false
  if (!inRange(p.dateFinished, f.finishedFrom, f.finishedTo)) return false
  return true
}

/**
 * The projects in the chosen view that match the search and the filters that count there, in the
 * order they came. `fabricNames` maps a fabric id to the words to find it by; a fabric that's gone
 * is found by the name saved when the project was finished.
 */
export function filterProjects(
  projects: readonly Project[],
  filters: ProjectFilters,
  fabricNames: ReadonlyMap<string, string> = new Map(),
): Project[] {
  const f = activeProjectFilters(filters)
  const words = searchWords(f.q)
  return projects.filter((p) => {
    if (!matchesProjectFilters(p, f)) return false
    if (!words.length) return true
    const text = projectSearchText(p, fabricNames)
    return words.every((w) => text.includes(w))
  })
}

/** The words a fabric is found by in the project search ("Charm Pack Laguna Sunrise Moda"). */
export function fabricSearchWords(f: Fabric): string {
  return [fabricKicker(f), fabricTitle(f), f.name, f.collection, f.maker].filter(Boolean).join(' ')
}

export const STATUS_WORDS: Record<ProjectStatus, string> = {
  planned: 'Planned',
  in_progress: 'In progress',
  finished: 'Finished',
}

/** One chip per filter that counts in this view (prototype `projChips`, plus the date ranges). */
export function projectFilterChips(filters: ProjectFilters): FilterChip[] {
  const f = activeProjectFilters(filters)
  const chips: FilterChip[] = []
  if (f.status) chips.push({ id: 'status', label: STATUS_WORDS[f.status] })
  if (f.needsFabric) chips.push({ id: 'needsFabric', label: 'Still needs fabric' })
  if (f.type) chips.push({ id: 'type', label: PROJECT_TYPES[f.type].label })
  if (f.startedFrom) chips.push({ id: 'startedFrom', label: `Started from ${formatDay(f.startedFrom)}` })
  if (f.startedTo) chips.push({ id: 'startedTo', label: `Started until ${formatDay(f.startedTo)}` })
  if (f.finishedFrom) chips.push({ id: 'finishedFrom', label: `Finished from ${formatDay(f.finishedFrom)}` })
  if (f.finishedTo) chips.push({ id: 'finishedTo', label: `Finished until ${formatDay(f.finishedTo)}` })
  return chips
}

const PROJECT_CHIPS = ['status', 'type', 'startedFrom', 'startedTo', 'finishedFrom', 'finishedTo'] as const

/** The filters without the chip she removed. */
export function removeProjectChip(filters: ProjectFilters, id: string): ProjectFilters {
  if (id === 'needsFabric') return { ...filters, needsFabric: false }
  const key = oneOf(id, PROJECT_CHIPS)
  return key ? { ...filters, [key]: null } : filters
}

/** No search and no filters, in the same view (prototype `projClear`). */
export function clearProjectFilters(filters: ProjectFilters): ProjectFilters {
  return { ...NO_PROJECT_FILTERS, view: filters.view }
}

/** Any date filter that counts in this view, so "More filters" can start open. */
export function hasProjectDateFilters(filters: ProjectFilters): boolean {
  const f = activeProjectFilters(filters)
  return Boolean(f.startedFrom || f.startedTo || f.finishedFrom || f.finishedTo)
}
