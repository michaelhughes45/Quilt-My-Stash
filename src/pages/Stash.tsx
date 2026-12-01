import { useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { PlusIcon } from '../components/icons'
import { PageHeading } from '../components/layout/PageHeading'
import { SortSelect } from '../components/stash/SortSelect'
import { StashCard } from '../components/stash/StashCard'
import { StashTable } from '../components/stash/StashTable'
import { useFabrics } from '../hooks/useFabrics'
import {
  FABRIC_SORTS,
  nextSortForColumn,
  readFabricSort,
  sortFabrics,
  writeFabricSort,
  type FabricSort,
  type FabricSortKey,
} from '../lib/sortFabrics'
import { stashReturnState } from '../lib/stashReturn'
import styles from './Stash.module.css'

function AddFabricButton() {
  return (
    <Link to="/stash/new" state={stashReturnState(useLocation().search)} className="btn primary">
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

/** `/stash`: every fabric as cards on phones and a sortable table on wide screens (prototype `pageStash`). */
export default function Stash() {
  const { data: fabrics, isPending, isError, error, refetch, isFetching } = useFabrics()
  const [params, setParams] = useSearchParams()
  const [announcement, setAnnouncement] = useState('')
  const sort = readFabricSort(params)
  const { sort: sortKey, dir } = sort
  const sorted = useMemo(() => (fabrics ? sortFabrics(fabrics, { sort: sortKey, dir }) : []), [fabrics, sortKey, dir])

  function changeSort(next: FabricSort) {
    // A new history entry, so the back button goes to the order she had before.
    setParams(writeFabricSort(params, next))
    setAnnouncement(sortWords(next))
  }
  const sortByColumn = (column: FabricSortKey) => changeSort(nextSortForColumn(sort, column))

  const heading = (
    <PageHeading title="My stash" sub={fabrics?.length ? countWords(fabrics.length) : undefined} actions={<AddFabricButton />} />
  )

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
      <div className={styles.toolbar}>
        <SortSelect sort={sort} onChange={changeSort} />
      </div>
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
      <ul className={styles.cards}>
        {sorted.map((f) => (
          <li key={f.id}>
            <StashCard fabric={f} />
          </li>
        ))}
      </ul>
      <div className={styles.table}>
        <StashTable fabrics={sorted} sort={sort} onSortColumn={sortByColumn} />
      </div>
    </>
  )
}
