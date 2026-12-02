import { useMemo } from 'react'
import { planFinish, previewLine, shortLines } from '../../lib/finish'
import { itemQty } from '../../lib/projectPage'
import { componentLabel } from '../../lib/projectTypes'
import { hasAmount, stillNeed } from '../../lib/stash'
import type { ProjectDetail } from '../../types/projects'
import { ConfirmSheet } from '../ConfirmSheet'
import { FinishPreview } from './FinishReport'
import styles from './FinishSheet.module.css'

interface FinishSheetProps {
  open: boolean
  project: ProjectDetail
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** "½ yd binding", or "1 zipper" (an item counted one by one already says what it is). */
function stillNeededText(p: ProjectDetail): string {
  return p.components
    .filter((c) => hasAmount(c) && stillNeed(c) > 0)
    .map((c) => (c.unit === 'each' ? itemQty(c, stillNeed(c)) : `${itemQty(c, stillNeed(c))} ${componentLabel(c).toLowerCase()}`))
    .join(', ')
}

/** "Finish {name}?" (prototype `askFinish`): what's still needed, what comes out of the stash, and that it can't be undone. */
export function FinishSheet({ open, project: p, busy, onConfirm, onCancel }: FinishSheetProps) {
  const plan = useMemo(() => planFinish(p, p.fabrics, []), [p])
  const missing = stillNeededText(p)
  const short = shortLines(plan)

  return (
    <ConfirmSheet
      open={open}
      title={`Finish ${p.name}?`}
      message={
        <>
          {missing && (
            <div className={styles.warnbox}>
              <b>Still needed: {missing}</b>
              <span>That's fine if you used fabric that isn't in your stash. Otherwise, pick it from your stash first.</span>
            </div>
          )}
          <p>We'll mark it finished today and take the fabric you set aside out of your stash:</p>
          {plan.steps.length > 0 ? (
            <FinishPreview lines={plan.steps.map(previewLine)} />
          ) : (
            <p className="muted">No stash fabric was set aside, so your stash won't change.</p>
          )}
          {short.map((line) => (
            <p key={line} className={styles.short}>
              {line}
            </p>
          ))}
          <p>
            <b>This can't be undone.</b> If you move it back to in progress later, the fabric won't come back to your stash.
          </p>
        </>
      }
      confirmLabel={busy ? 'Finishing…' : 'Finish project'}
      tone="thread"
      busy={busy}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  )
}
