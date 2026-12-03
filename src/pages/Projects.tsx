import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { FilterBar } from '../components/FilterBar'
import { PlusIcon } from '../components/icons'
import { PageHeading } from '../components/layout/PageHeading'
import { OfflineBanner, OfflineButton } from '../components/OfflineBanner'
import { ProjectCard } from '../components/projects/ProjectCard'
import { ProjectFilterSheet } from '../components/projects/ProjectFilterSheet'
import { ViewToggle } from '../components/projects/ViewToggle'
import { SortSelect } from '../components/SortSelect'
import { useFabrics } from '../hooks/useFabrics'
import { useOnline } from '../hooks/useOnline'
import { useProjects } from '../hooks/useProjects'
import { useUrlFilters } from '../hooks/useUrlFilters'
import {
  clearProjectFilters,
  fabricSearchWords,
  filterProjects,
  firstProjectDir,
  isInView,
  PROJECT_SORTS,
  projectFilterChips,
  projectFiltersFromParams,
  projectFiltersToParams,
  readProjectSort,
  removeProjectChip,
  sortProjects,
  writeProjectSort,
  type ProjectFilters,
  type ProjectSort,
  type ProjectView,
} from '../lib/filters'
import { isNoSignal } from '../lib/api'
import type { Project } from '../types/projects'
import styles from './Projects.module.css'

function NewProjectButton({ first = false }: { first?: boolean }) {
  if (!useOnline())
    return (
      <OfflineButton className="btn primary">
        <PlusIcon /> {first ? 'Create your first project' : 'New project'}
      </OfflineButton>
    )
  return (
    <Link to="/projects/new" className="btn primary">
      <PlusIcon /> {first ? 'Create your first project' : 'New project'}
    </Link>
  )
}

/** How the order reads aloud after a sort: "Sorted by Date started, newest first." */
function sortWords({ sort, dir }: ProjectSort): string {
  const words = sort === 'name' || sort === 'type' ? { asc: 'A to Z', desc: 'Z to A' } : { asc: 'oldest first', desc: 'newest first' }
  return `Sorted by ${PROJECT_SORTS[sort]}, ${words[dir]}.`
}
const VIEW_WORDS: Record<ProjectView, string> = { ongoing: 'ongoing', finished: 'finished' }

const isFiltered = (f: ProjectFilters) => projectFilterChips(f).length > 0 || f.q.trim() !== ''

/** Fabric id → the words to find it by, so a project can be searched by the fabric set aside for it. */
function useFabricNames(): ReadonlyMap<string, string> {
  const { data: fabrics } = useFabrics()
  return useMemo(() => new Map((fabrics ?? []).map((f) => [f.id, fabricSearchWords(f)])), [fabrics])
}

function viewCounts(projects: readonly Project[]): Record<ProjectView, number> {
  const ongoing = projects.filter((p) => isInView(p, 'ongoing')).length
  return { ongoing, finished: projects.length - ongoing }
}

/** `/projects`: the Ongoing | Finished toggle, search and filters, and a card per project (prototype `pageProjects`). */
export default function Projects() {
  const { data: projects, isPending, isError, error, refetch, isFetching, dataUpdatedAt, isRefetchError } = useProjects()
  const online = useOnline()
  const { params, setParams, filters, setFilters } = useUrlFilters(projectFiltersFromParams, projectFiltersToParams)
  const fabricNames = useFabricNames()
  const [announcement, setAnnouncement] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const sort = readProjectSort(params)
  const { sort: sortKey, dir } = sort
  const matching = useMemo(() => (projects ? filterProjects(projects, filters, fabricNames) : []), [projects, filters, fabricNames])
  const shown = useMemo(() => sortProjects(matching, { sort: sortKey, dir }), [matching, sortKey, dir])
  const chips = useMemo(() => projectFilterChips(filters), [filters])
  const counts = useMemo(() => viewCounts(projects ?? []), [projects])

  function announceCount(next: ProjectFilters) {
    const n = projects ? filterProjects(projects, next, fabricNames).length : 0
    const all = counts[next.view]
    const kind = `${VIEW_WORDS[next.view]} ${all === 1 ? 'project' : 'projects'}`
    setAnnouncement(isFiltered(next) ? `Showing ${n} of ${all} ${kind}.` : `Showing all ${all} ${kind}.`)
  }

  function changeFilters(next: ProjectFilters) {
    setFilters(next)
    announceCount(next)
  }

  function changeSort(next: ProjectSort) {
    setParams(writeProjectSort(params, next))
    setAnnouncement(sortWords(next))
  }

  function search(q: string) {
    // Starting a search adds a history entry; typing more replaces it (same as the stash).
    setFilters((current) => ({ ...current, q }), { replace: filters.q.trim() !== '' })
    announceCount({ ...filters, q })
  }

  const clearAll = () => changeFilters(clearProjectFilters(filters))
  const heading = (
    <>
      <PageHeading title="Projects" actions={<NewProjectButton />} />
      <OfflineBanner savedAt={dataUpdatedAt} weakSignal={isRefetchError && isNoSignal(error)} />
    </>
  )

  // Offline with nothing saved: the banner says to connect once.
  if (isPending && !online) return heading

  if (isPending)
    return (
      <>
        {heading}
        <p className="muted card" role="status">
          Getting your projects…
        </p>
      </>
    )

  // Only when there is nothing to show: a failed refresh in the background keeps the cards she has.
  if (isError && !projects)
    return (
      <>
        {heading}
        <div className={`card ${styles.problem}`} role="alert">
          <h2>We couldn't load your projects</h2>
          <p>{error.message}</p>
          <button type="button" className="btn" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? 'Trying…' : 'Try again'}
          </button>
        </div>
      </>
    )

  const viewEmpty = counts[filters.view] === 0

  return (
    <>
      {heading}
      <ViewToggle value={filters.view} counts={counts} onChange={(view) => changeFilters({ ...filters, view })} />
      {!viewEmpty && (
        <FilterBar
          search={filters.q}
          onSearch={search}
          searchLabel="Search projects, notes or fabric"
          searchPlaceholder="Search projects"
          filterCount={chips.length}
          onOpenFilters={() => setSheetOpen(true)}
          sort={<SortSelect sort={sort} options={PROJECT_SORTS} firstDir={firstProjectDir} onChange={changeSort} />}
          chips={chips}
          onRemoveChip={(id) => changeFilters(removeProjectChip(filters, id))}
          onClearAll={clearAll}
        />
      )}
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
      {viewEmpty ? (
        <EmptyView view={filters.view} noProjects={projects.length === 0} />
      ) : shown.length ? (
        <ul className={styles.grid}>
          {shown.map((p) => (
            <li key={p.id}>
              <ProjectCard project={p} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">
          <h2>No project matches.</h2>
          <p className="muted">Try a different search or clear the filters.</p>
          <button type="button" className="btn" onClick={clearAll}>
            Clear filters
          </button>
        </div>
      )}
      <ProjectFilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        filters={filters}
        onChange={changeFilters}
        sort={sort}
        onSortChange={changeSort}
        onClear={clearAll}
        resultCount={matching.length}
      />
    </>
  )
}

/** Nothing in this view yet (prototype `updateProjList` empty states). */
function EmptyView({ view, noProjects }: { view: ProjectView; noProjects: boolean }) {
  if (view === 'ongoing')
    return (
      <div className="empty">
        <h2>No projects on the go.</h2>
        <p className="muted">Plan your next quilt and pick fabric for it from your stash.</p>
        <NewProjectButton first={noProjects} />
      </div>
    )
  return (
    <div className="empty">
      <h2>Nothing finished yet.</h2>
      <p className="muted">When you finish a project, it will show up here.</p>
      {noProjects && <NewProjectButton first />}
    </div>
  )
}
