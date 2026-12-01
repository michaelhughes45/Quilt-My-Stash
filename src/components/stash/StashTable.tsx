import { useId, type MouseEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { fabricFree, fabricKicker, fabricQty, fabricTitle } from '../../lib/fabricText'
import { isPositive } from '../../lib/fractions'
import { FABRIC_SORTS, type FabricSort, type FabricSortKey } from '../../lib/sortFabrics'
import { stashReturnState } from '../../lib/stashReturn'
import type { Fabric } from '../../types/fabrics'
import { ArrowUpIcon, ProjectsIcon } from '../icons'
import { Swatch } from './Swatch'
import styles from './StashTable.module.css'

interface StashTableProps {
  fabrics: Fabric[]
  sort: FabricSort
  onSortColumn: (column: FabricSortKey) => void
}

interface SortHeaderProps {
  column: FabricSortKey
  label: string
  sort: FabricSort
  numeric?: boolean
  onSortColumn: (column: FabricSortKey) => void
}

/** A column header that sorts. `aria-sort` only on the sorted column; the arrow is drawn from it in CSS. */
function SortHeader({ column, label, sort, numeric, onSortColumn }: SortHeaderProps) {
  const on = sort.sort === column
  return (
    <th
      scope="col"
      className={numeric ? styles.n : undefined}
      aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      <button type="button" aria-description="Sortable" onClick={() => onSortColumn(column)}>
        {label}
        <span className={styles.arrow} aria-hidden="true">
          <ArrowUpIcon />
        </span>
      </button>
    </th>
  )
}

/** A whole row opens the fabric with a mouse; the fabric's name is the real link for keyboards and screen readers. */
function useRowClick() {
  const navigate = useNavigate()
  const { search } = useLocation()
  return (event: MouseEvent<HTMLTableRowElement>, id: string) => {
    if ((event.target as Element).closest('a, button')) return
    if (window.getSelection()?.toString()) return
    navigate(`/stash/${id}`, { state: stashReturnState(search) })
  }
}

/** The stash as a spreadsheet-style table on wide screens (prototype `table.stash`, eight columns). */
export function StashTable({ fabrics, sort, onSortColumn }: StashTableProps) {
  const captionId = useId()
  const returnState = stashReturnState(useLocation().search)
  const onRowClick = useRowClick()
  const header = { sort, onSortColumn }

  return (
    <div className={styles.wrap} role="region" aria-labelledby={captionId} tabIndex={0}>
      <table className={styles.table}>
        <caption id={captionId} className="visually-hidden">
          Your fabric, sorted by {FABRIC_SORTS[sort.sort].toLowerCase()}
        </caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">Swatch</span>
            </th>
            <SortHeader column="name" label="Fabric" {...header} />
            <SortHeader column="collection" label="Collection · maker" {...header} />
            <th scope="col">Categories</th>
            <SortHeader column="qty" label="Have" numeric {...header} />
            <SortHeader column="spoken" label="Spoken for" numeric {...header} />
            <SortHeader column="avail" label="Free" numeric {...header} />
            <th scope="col">Projects</th>
          </tr>
        </thead>
        <tbody>
          {fabrics.map((f) => {
            const free = fabricFree(f)
            const short = free.label === 'Short by'
            return (
              <tr key={f.id} onClick={(e) => onRowClick(e, f.id)}>
                <td>
                  <Swatch fabricId={f.id} size="row" />
                </td>
                <td>
                  <Link to={`/stash/${f.id}`} state={returnState} className={styles.name}>
                    {fabricTitle(f)}
                  </Link>
                  <small>{fabricKicker(f)}</small>
                </td>
                <td>
                  {f.collection}
                  {f.maker && <small>{f.maker}</small>}
                </td>
                <td>
                  <span className="chips">
                    {f.categories.map((c) => (
                      <span key={c.id} className="chip">
                        {c.name}
                      </span>
                    ))}
                  </span>
                </td>
                <td className={styles.n}>{fabricQty(f, f.qty)}</td>
                <td className={styles.n}>{isPositive(f.spokenFor) ? fabricQty(f, f.spokenFor) : '—'}</td>
                <td className={`${styles.n} ${short ? styles.short : free.text === 'None' ? styles.none : ''}`}>
                  {short ? `Short by ${free.text}` : free.text}
                </td>
                <td>
                  <span className="chips">
                    {f.projectNames.map((name, i) => (
                      <span key={`${i}-${name}`} className="chip proj">
                        <ProjectsIcon />
                        {name}
                      </span>
                    ))}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
