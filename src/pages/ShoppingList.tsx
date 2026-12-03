import { useEffect, useMemo } from 'react'
import { PageHeading } from '../components/layout/PageHeading'
import { OfflineBanner } from '../components/OfflineBanner'
import { ShoppingGroup } from '../components/shopping/ShoppingGroup'
import { ShortGroup } from '../components/shopping/ShortGroup'
import styles from '../components/shopping/Shopping.module.css'
import { useFabrics } from '../hooks/useFabrics'
import { useOnline } from '../hooks/useOnline'
import { useProjects } from '../hooks/useProjects'
import { keepShoppingTicks, useShoppingTicks } from '../hooks/useShoppingTicks'
import { isNoSignal } from '../lib/api'
import { shoppingList, shoppingSubtitle } from '../lib/shopping'

/** `/shopping`: what her planned and in-progress projects still need, for the fabric shop (prototype `pageShopping`). */
export default function ShoppingList() {
  const projects = useProjects()
  const fabrics = useFabrics()
  const { ticks, setTicked, clear } = useShoppingTicks()
  const online = useOnline()
  // The older of the two copies it's worked out from (0 when either was never saved).
  const savedAt = Math.min(projects.dataUpdatedAt, fabrics.dataUpdatedAt)
  const weakSignal = [projects, fabrics].some((q) => q.isRefetchError && isNoSignal(q.error))
  const list = useMemo(
    () => (projects.data && fabrics.data ? shoppingList(projects.data, fabrics.data) : null),
    [projects.data, fabrics.data],
  )

  // A covered item has left the list: forget its tick, so it doesn't come back ticked.
  useEffect(() => {
    if (list) keepShoppingTicks(new Set(list.groups.flatMap((g) => g.items.map((i) => i.componentId))))
  }, [list])

  if (!list) {
    const failed = (projects.isError && !projects.data) || (fabrics.isError && !fabrics.data)
    const retry = () => {
      if (!projects.data) void projects.refetch()
      if (!fabrics.data) void fabrics.refetch()
    }
    const trying = projects.isFetching || fabrics.isFetching
    return (
      <>
        <PageHeading title="Shopping list" />
        <OfflineBanner savedAt={savedAt} weakSignal={weakSignal} />
        {failed ? (
          <div className={`card ${styles.problem}`} role="alert">
            <h2>We couldn't load your shopping list</h2>
            <p>{(projects.error ?? fabrics.error)?.message}</p>
            <button type="button" className="btn" onClick={retry} disabled={trying}>
              {trying ? 'Trying…' : 'Try again'}
            </button>
          </div>
        ) : (
          // Offline with nothing saved, the banner says it all.
          online && (
            <p className="muted card" role="status">
              Getting your shopping list…
            </p>
          )
        )}
      </>
    )
  }

  const anyTicked = ticks.length > 0

  return (
    <>
      <PageHeading
        title="Shopping list"
        sub={shoppingSubtitle(list.count)}
        actions={
          anyTicked && list.count > 0 ? (
            <button type="button" className="btn" onClick={clear}>
              Clear ticks
            </button>
          ) : undefined
        }
      />
      <OfflineBanner savedAt={savedAt} weakSignal={weakSignal} />
      {list.count ? (
        <div className={styles.page}>
          {list.groups.map((g) => (
            <ShoppingGroup key={g.project.id} group={g} ticks={ticks} onTick={setTicked} />
          ))}
          <ShortGroup fabrics={list.short} />
          <p className={styles.footnote}>
            Ticks are kept on this phone. When you've bought something, tap "Add it to my stash" and it's set aside for that
            project too.
          </p>
        </div>
      ) : (
        <div className="empty">
          <h2>Nothing to buy.</h2>
          <p className="muted">Every project has its fabric.</p>
        </div>
      )}
    </>
  )
}
