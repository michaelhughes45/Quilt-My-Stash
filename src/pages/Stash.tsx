import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { FilterBar } from '../components/FilterBar'
import { PlusIcon } from '../components/icons'
import { PageHeading } from '../components/layout/PageHeading'
import { OfflineBanner, OfflineButton } from '../components/OfflineBanner'
import { SortSelect } from '../components/SortSelect'
import { StashCard } from '../components/stash/StashCard'
import { StashFilterSheet } from '../components/stash/StashFilterSheet'
import { StashTable } from '../components/stash/StashTable'
import { useCategories } from '../hooks/useCategories'
import { useFabrics } from '../hooks/useFabrics'
import { useOnline } from '../hooks/useOnline'
import { useUrlFilters } from '../hooks/useUrlFilters'
import { PRECUT_TYPES } from '../lib/fabricOptions'
import {
  distinctValues,
  FABRIC_SORTS,
  firstDir,
  fabricFilterChips,
  fabricFiltersFromParams,
  fabricFiltersToParams,
  filterFabrics,
  nextSortForColumn,
  NO_FABRIC_FILTERS,
  readFabricSort,
  removeFabricChip,
  sortFabrics,
  writeFabricSort,
  type FabricFilters,
  type FabricSort,
  type FabricSortKey,
} from '../lib/filters'
import { isNoSignal } from '../lib/api'
import { stashReturnState } from '../lib/stashReturn'
import type { Fabric } from '../types/fabrics'
import styles from './Stash.module.css'

function AddFabricButton() {
  const location = useLocation()
  if (!useOnline())
    return (
      <OfflineButton className="btn primary">
        <PlusIcon /> Add fabric
      </OfflineButton>
    )
  return (
    <Link to="/stash/new" state={stashReturnState(location.search)} className="btn primary">
      <PlusIcon /> Add fabric
    </Link>
  )
}

const countWords = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'fabric' : 'fabrics'}`

const ORDER_WORDS: Record<'words' | 'date' | 'amount', Record<FabricSort['dir'], string>> = {
  words: { asc: 'A to Z', desc: 'Z to A' },
  date: { asc: 'oldest first', desc: 'newest first' },
  amount: { asc: 'smallest first', desc: 'biggest first' },
}

/** How the order reads aloud after a sort: "Sorted by Name, A to Z." */
function sortWords({ sort, dir }: FabricSort): string {
  const kind = sort === 'added' ? 'date' : ['qty', 'spoken', 'avail'].includes(sort) ? 'amount' : 'words'
  return `Sorted by ${FABRIC_SORTS[sort]}, ${ORDER_WORDS[kind][dir]}.`
}

const isFiltered = (f: FabricFilters) => fabricFilterChips(f).length > 0 || f.q.trim() !== ''

/** Choices for the sheet's dropdowns and category chips, from what is in her stash. */
function useSheetLists(fabrics: Fabric[] | undefined) {
  const { data: categories } = useCategories()
  return useMemo(() => {
    const list = fabrics ?? []
    return {
      categories: distinctValues(categories ?? [], (c) => c.name),
      precutTypes: distinctValues([...PRECUT_TYPES, ...list.map((f) => f.precutType)], (t) => t),
      makers: distinctValues(list, (f) => f.maker),
    }
  }, [fabrics, categories])
}

/** `/stash`: search, filters and every fabric as cards on phones and a sortable table on wide screens (prototype `pageStash`). */
export default function Stash() {
  const { data: fabrics, isPending, isError, error, refetch, isFetching, dataUpdatedAt, isRefetchError } = useFabrics()
  const online = useOnline()
  const { params, setParams, filters, setFilters } = useUrlFilters(fabricFiltersFromParams, fabricFiltersToParams)
  const [announcement, setAnnouncement] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const lists = useSheetLists(fabrics)
  const sort = readFabricSort(params)
  const { sort: sortKey, dir } = sort
  const matching = useMemo(() => (fabrics ? filterFabrics(fabrics, filters) : []), [fabrics, filters])
  const shown = useMemo(() => sortFabrics(matching, { sort: sortKey, dir }), [matching, sortKey, dir])
  const chips = useMemo(() => fabricFilterChips(filters), [filters])
  const filtered = isFiltered(filters)
  const total = fabrics?.length ?? 0

  function changeSort(next: FabricSort) {
    // A new history entry, so the back button goes to the order she had before.
    setParams(writeFabricSort(params, next))
    setAnnouncement(sortWords(next))
  }
  const sortByColumn = (column: FabricSortKey) => changeSort(nextSortForColumn(sort, column))

  function announceCount(next: FabricFilters) {
    const n = fabrics ? filterFabrics(fabrics, next).length : 0
    setAnnouncement(isFiltered(next) ? `Showing ${n} of ${countWords(total)}.` : `Showing all ${countWords(total)}.`)
  }

  function changeFilters(next: FabricFilters) {
    setFilters(next)
    announceCount(next)
  }

  function search(q: string) {
    // Starting a search adds a history entry, so Back returns to the list without it. Typing more
    // replaces that entry, so Back doesn't step through every letter.
    setFilters((current) => ({ ...current, q }), { replace: filters.q.trim() !== '' })
    announceCount({ ...filters, q })
  }

  const clearAll = () => changeFilters(NO_FABRIC_FILTERS)

  const heading = (
    <>
      <PageHeading
        title="My stash"
        sub={total ? (filtered ? `${shown.length.toLocaleString('en-US')} of ${countWords(total)}` : countWords(total)) : undefined}
        actions={<AddFabricButton />}
      />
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
          Getting your fabric…
        </p>
      </>
    )

  // Only when there is nothing to show: a failed refresh in the background keeps the list she has.
  if (isError && !fabrics)
    return (
      <>
        {heading}
        <div className={`card ${styles.problem}`} role="alert">
          <h2>We couldn't load your stash</h2>
          <p>{error.message}</p>
          <button type="button" className="btn" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? 'Trying…' : 'Try again'}
          </button>
        </div>
      </>
    )

  if (!fabrics.length)
    return (
      <>
        {heading}
        <div className="empty">
          <h2>Your stash is empty.</h2>
          <p className="muted">Add your first fabric.</p>
          <AddFabricButton />
        </div>
      </>
    )

  return (
    <>
      {heading}
      <FilterBar
        search={filters.q}
        onSearch={search}
        searchLabel="Search fabric, collection, maker or category"
        searchPlaceholder="Search fabric"
        filterCount={chips.length}
        onOpenFilters={() => setSheetOpen(true)}
        sort={<SortSelect sort={sort} options={FABRIC_SORTS} firstDir={firstDir} onChange={changeSort} />}
        chips={chips}
        onRemoveChip={(id) => changeFilters(removeFabricChip(filters, id))}
        onClearAll={clearAll}
      />
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
      {shown.length ? (
        <>
          <ul className={styles.cards}>
            {shown.map((f) => (
              <li key={f.id}>
                <StashCard fabric={f} />
              </li>
            ))}
          </ul>
          <div className={styles.table}>
            <StashTable fabrics={shown} sort={sort} onSortColumn={sortByColumn} />
          </div>
        </>
      ) : (
        <div className="empty">
          <h2>No fabric matches.</h2>
          <p className="muted">Try a different search or clear the filters.</p>
          <button type="button" className="btn" onClick={clearAll}>
            Clear filters
          </button>
        </div>
      )}
      <StashFilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        filters={filters}
        onChange={changeFilters}
        sort={sort}
        onSortChange={changeSort}
        onClear={clearAll}
        resultCount={matching.length}
        {...lists}
      />
    </>
  )
}
