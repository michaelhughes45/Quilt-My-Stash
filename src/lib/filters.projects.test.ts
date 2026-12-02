import { describe, expect, it } from 'vitest'
import type { Project } from '../types/projects'
import {
  activeProjectFilters,
  clearProjectFilters,
  DEFAULT_PROJECT_SORT,
  filterProjects,
  firstProjectDir,
  hasProjectDateFilters,
  NO_PROJECT_FILTERS,
  projectFilterChips,
  projectFiltersFromParams,
  projectFiltersToParams,
  type ProjectFilters,
  readProjectSort,
  removeProjectChip,
  sortProjects,
  writeProjectSort,
} from './filters'

function project(id: string, over: Partial<Project> = {}): Project {
  return {
    id,
    name: id,
    type: 'quilt',
    status: 'planned',
    finishedSize: '60" x 72"',
    blockSize: null,
    mainImageId: null,
    dateStarted: null,
    dateFinished: null,
    components: [],
    progress: { covered: 0, total: 0 },
    stillNeedLabels: [],
    noteText: '',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...over,
  }
}

const alloc = (fabricId: string | null, fabricSnapshot: string | null = null) => ({
  id: `a-${fabricId ?? fabricSnapshot}`,
  fabricId,
  qty: 1,
  qtyDeducted: null,
  fabricSnapshot,
})

const item = (allocations: ReturnType<typeof alloc>[]) => ({
  id: 'c1',
  component: 'backing' as const,
  label: null,
  required: true,
  unit: 'yards' as const,
  qtyNeeded: 2,
  sortOrder: 0,
  allocations,
})

const filters = (over: Partial<ProjectFilters> = {}): ProjectFilters => ({ ...NO_PROJECT_FILTERS, ...over })
const ids = (list: Project[]) => list.map((p) => p.id)

const PROJECTS = [
  project('Sunrise', { status: 'in_progress', dateStarted: '2026-03-03', stillNeedLabels: ['Backing'], updatedAt: '2026-04-01T00:00:00Z' }),
  project('Baskets', { status: 'planned', type: 'runner', updatedAt: '2026-05-01T00:00:00Z' }),
  project('Stars', { status: 'finished', dateStarted: '2025-09-01', dateFinished: '2025-11-12', updatedAt: '2025-11-12T00:00:00Z' }),
  project('Tote', { status: 'finished', type: 'bag', dateStarted: '2026-01-02', dateFinished: '2026-02-20', updatedAt: '2026-02-20T00:00:00Z' }),
]

describe('filterProjects', () => {
  it('shows planned and in-progress projects as Ongoing, the rest as Finished', () => {
    expect(ids(filterProjects(PROJECTS, filters()))).toEqual(['Sunrise', 'Baskets'])
    expect(ids(filterProjects(PROJECTS, filters({ view: 'finished' })))).toEqual(['Stars', 'Tote'])
  })

  it('filters by status, "Still needs fabric" and type', () => {
    expect(ids(filterProjects(PROJECTS, filters({ status: 'planned' })))).toEqual(['Baskets'])
    expect(ids(filterProjects(PROJECTS, filters({ needsFabric: true })))).toEqual(['Sunrise'])
    expect(ids(filterProjects(PROJECTS, filters({ view: 'finished', type: 'bag' })))).toEqual(['Tote'])
  })

  it('ignores status and "Still needs fabric" in the Finished view', () => {
    expect(ids(filterProjects(PROJECTS, filters({ view: 'finished', status: 'planned', needsFabric: true })))).toEqual(['Stars', 'Tote'])
  })

  it('filters by the finished-date range, both days included', () => {
    const f = filters({ view: 'finished', finishedFrom: '2025-11-12', finishedTo: '2026-01-31' })
    expect(ids(filterProjects(PROJECTS, f))).toEqual(['Stars'])
    expect(ids(filterProjects(PROJECTS, filters({ view: 'finished', finishedFrom: '2026-02-20' })))).toEqual(['Tote'])
    expect(ids(filterProjects(PROJECTS, filters({ view: 'finished', finishedTo: '2025-11-11' })))).toEqual([])
  })

  it('ignores the finished-date range in the Ongoing view', () => {
    expect(ids(filterProjects(PROJECTS, filters({ finishedFrom: '2030-01-01' })))).toEqual(['Sunrise', 'Baskets'])
  })

  it('filters by the started-date range; a project not started yet never matches one', () => {
    expect(ids(filterProjects(PROJECTS, filters({ startedFrom: '2026-03-01' })))).toEqual(['Sunrise'])
    expect(ids(filterProjects(PROJECTS, filters({ view: 'finished', startedTo: '2025-12-31' })))).toEqual(['Stars'])
  })

  it('searches the name and type in any capitals, every word', () => {
    expect(ids(filterProjects(PROJECTS, filters({ q: 'SUNRISE' })))).toEqual(['Sunrise'])
    expect(ids(filterProjects(PROJECTS, filters({ q: 'table runner' })))).toEqual(['Baskets'])
    expect(ids(filterProjects(PROJECTS, filters({ q: 'sunrise runner' })))).toEqual([])
  })

  it('searches the fabric set aside, and a deleted fabric by its saved name', () => {
    const list = [
      project('A', { components: [item([alloc('f1')])] }),
      project('B', { components: [item([alloc(null, 'Charm Pack · Laguna Sunrise')])] }),
    ]
    const names = new Map([['f1', 'Yardage Navy flannel Moda']])
    expect(ids(filterProjects(list, filters({ q: 'flannel' }), names))).toEqual(['A'])
    expect(ids(filterProjects(list, filters({ q: 'laguna' }), names))).toEqual(['B'])
  })

  it('searches the notes, every word in any capitals', () => {
    const list = [
      project('A', { noteText: 'For the new baby in March.\nKeep it soft, minky on the back.' }),
      project('B', { noteText: 'Gift for the neighbors.' }),
      project('C'),
    ]
    expect(ids(filterProjects(list, filters({ q: 'MINKY' })))).toEqual(['A'])
    expect(ids(filterProjects(list, filters({ q: 'baby soft' })))).toEqual(['A'])
    expect(ids(filterProjects(list, filters({ q: 'gift' })))).toEqual(['B'])
  })
})

describe('sortProjects', () => {
  const ongoing = [
    project('b', { type: 'runner', dateStarted: '2026-03-01', updatedAt: '2026-01-03T00:00:00Z' }),
    project('a', { type: 'quilt', dateStarted: null, updatedAt: '2026-01-02T00:00:00Z' }),
    project('C', { type: 'bag', dateStarted: '2026-04-01', updatedAt: '2026-01-04T00:00:00Z' }),
  ]

  it('sorts by last updated, newest first, by default', () => {
    expect(ids(sortProjects(ongoing, DEFAULT_PROJECT_SORT))).toEqual(['C', 'b', 'a'])
  })

  it('sorts by name A to Z in any capitals', () => {
    expect(ids(sortProjects(ongoing, { sort: 'name', dir: 'asc' }))).toEqual(['a', 'b', 'C'])
    expect(ids(sortProjects(ongoing, { sort: 'name', dir: 'desc' }))).toEqual(['C', 'b', 'a'])
  })

  it('sorts by type name', () => {
    expect(ids(sortProjects(ongoing, { sort: 'type', dir: 'asc' }))).toEqual(['C', 'a', 'b'])
  })

  it('puts a project without the date last, both ways', () => {
    expect(ids(sortProjects(ongoing, { sort: 'started', dir: 'desc' }))).toEqual(['C', 'b', 'a'])
    expect(ids(sortProjects(ongoing, { sort: 'started', dir: 'asc' }))).toEqual(['b', 'C', 'a'])
  })

  it('sorts by date finished', () => {
    const done = PROJECTS.filter((p) => p.status === 'finished')
    expect(ids(sortProjects(done, { sort: 'finished', dir: 'desc' }))).toEqual(['Tote', 'Stars'])
  })
})

describe('project sort in the URL', () => {
  it('reads the sort, falling back to the default', () => {
    expect(readProjectSort(new URLSearchParams('sort=name'))).toEqual({ sort: 'name', dir: 'asc' })
    expect(readProjectSort(new URLSearchParams('sort=started&dir=asc'))).toEqual({ sort: 'started', dir: 'asc' })
    expect(readProjectSort(new URLSearchParams('sort=nope'))).toEqual(DEFAULT_PROJECT_SORT)
  })

  it('writes nothing for the default and keeps other params', () => {
    const base = new URLSearchParams('view=finished&sort=name&dir=asc')
    expect(writeProjectSort(base, DEFAULT_PROJECT_SORT).toString()).toBe('view=finished')
    expect(writeProjectSort(new URLSearchParams('q=x'), { sort: 'type', dir: 'asc' }).toString()).toBe('q=x&sort=type&dir=asc')
  })

  it('starts dates newest first and words A to Z', () => {
    expect(firstProjectDir('finished')).toBe('desc')
    expect(firstProjectDir('name')).toBe('asc')
  })
})

describe('project filters in the URL', () => {
  it('round-trips every filter', () => {
    const f = filters({
      view: 'finished',
      q: 'star',
      status: 'in_progress',
      needsFabric: true,
      type: 'bag',
      startedFrom: '2025-01-01',
      startedTo: '2025-12-31',
      finishedFrom: '2025-06-01',
      finishedTo: '2026-01-31',
    })
    expect(projectFiltersFromParams(projectFiltersToParams(f))).toEqual(f)
  })

  it('writes nothing for Ongoing with no filters, and keeps the sort', () => {
    expect(projectFiltersToParams(NO_PROJECT_FILTERS, new URLSearchParams('view=finished&q=a&sort=name')).toString()).toBe('sort=name')
  })

  it('drops values it can not use', () => {
    const f = projectFiltersFromParams(new URLSearchParams('view=all&status=finished&need=1&type=table&sfrom=2026-02-30&fto=soon'))
    expect(f).toEqual(NO_PROJECT_FILTERS)
  })

  it('cuts a long search to 100 letters', () => {
    expect(projectFiltersFromParams(new URLSearchParams(`q=${'a'.repeat(300)}`)).q).toHaveLength(100)
  })
})

describe('project filter chips', () => {
  it('shows only the filters that count in the view', () => {
    const f = filters({ status: 'planned', needsFabric: true, type: 'quilt', finishedFrom: '2020-01-01' })
    expect(projectFilterChips(f).map((c) => c.label)).toEqual(['Planned', 'Still needs fabric', 'Quilt'])
    const finished = { ...f, view: 'finished' as const }
    expect(projectFilterChips(finished).map((c) => c.label)).toEqual(['Quilt', 'Finished from Jan 1, 2020'])
  })

  it('removes the chip she taps', () => {
    const f = filters({ needsFabric: true, type: 'bag', startedTo: '2026-01-01' })
    expect(removeProjectChip(f, 'needsFabric').needsFabric).toBe(false)
    expect(removeProjectChip(f, 'type').type).toBeNull()
    expect(removeProjectChip(f, 'startedTo').startedTo).toBeNull()
    expect(removeProjectChip(f, 'nope')).toEqual(f)
  })

  it('clears everything but the view', () => {
    expect(clearProjectFilters(filters({ view: 'finished', q: 'x', type: 'bag' }))).toEqual(filters({ view: 'finished' }))
  })

  it('knows when a date filter is on in this view', () => {
    expect(hasProjectDateFilters(filters({ finishedTo: '2026-01-01' }))).toBe(false)
    expect(hasProjectDateFilters(filters({ view: 'finished', finishedTo: '2026-01-01' }))).toBe(true)
    expect(activeProjectFilters(filters({ view: 'finished', status: 'planned' })).status).toBeNull()
  })
})
