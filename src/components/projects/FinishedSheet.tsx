import { useId, useMemo } from 'react'
import { formatDay, formatDuration } from '../../lib/dates'
import { photoSrc } from '../../lib/photos'
import { PROJECT_TYPES } from '../../lib/projectTypes'
import { projectSwatches } from '../../lib/swatches'
import type { FinishReportLine, ProjectDetail } from '../../types/projects'
import { CameraIcon } from '../icons'
import { Patchwork } from '../Patchwork'
import { PhotoInput } from '../PhotoInput'
import { Sheet } from '../Sheet'
import { FinishReport } from './FinishReport'
import styles from './FinishedSheet.module.css'

interface FinishedSheetProps {
  open: boolean
  project: ProjectDetail
  report: readonly FinishReportLine[]
  onClose: () => void
  /** "Add finished photo": becomes the main photo. */
  onAddPhoto: (file: File) => void
}

// The binding: a rectangle just inside the edge. pathLength="1" lets the CSS draw it with 0–1 dash offsets.
const EDGE = 'M8 8H312V192H8Z'

/**
 * The celebration after Finish (prototype `finishedSheet`): the quilt's squares are laid down
 * from the top-left corner, the binding is stitched on around the edge, and a label with the
 * finish date is sewn on. About 3 seconds; with reduced motion it simply shows the finished quilt.
 * Then what changed in her stash.
 */
export function FinishedSheet({ open, project: p, report, onClose, onAddPhoto }: FinishedSheetProps) {
  const hasPhoto = p.mainImageId !== null
  const took = formatDuration(p.dateStarted, p.dateFinished)
  const facts = [took, p.finishedSize].filter(Boolean).join(' · ')

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`${p.name} is done!`}
      hideClose
      before={open && <Celebration project={p} />}
    >
      {facts && <p className={styles.facts}>{facts}</p>}
      <section className={styles.section} aria-labelledby="finish-report">
        <h2 id="finish-report" className={styles.heading}>
          What changed in your stash
        </h2>
        <FinishReport lines={report} />
      </section>
      {!hasPhoto && (
        <div className={styles.photo}>
          <b>Add a photo of the finished {PROJECT_TYPES[p.type].label.toLowerCase()}?</b>
          <span className="muted">It becomes the main photo. Earlier photos stay in the gallery.</span>
          <PhotoInput className="btn primary" onFile={onAddPhoto}>
            <CameraIcon /> Add finished photo
          </PhotoInput>
        </div>
      )}
      <button type="button" className="btn" onClick={onClose}>
        {hasPhoto ? 'Done' : 'Maybe later'}
      </button>
    </Sheet>
  )
}

/** Mounted each time the sheet opens, so the animation plays from the start. */
function Celebration({ project: p }: { project: ProjectDetail }) {
  const { swatches, background } = useMemo(() => projectSwatches(p.components), [p.components])
  // useId can contain characters that url(#…) doesn't accept.
  const maskId = `sew-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    // Focus starts on the picture, so the sheet opens at the top (focusing the button at the bottom scrolls past it).
    <div className={styles.hero} role="img" aria-label={`${p.name}, finished`} tabIndex={-1} data-autofocus>
      {p.mainImageId ? (
        <img src={photoSrc(p.mainImageId)} alt="" className={styles.patch} />
      ) : (
        <Patchwork swatches={swatches} background={background} cols={8} rows={5} stagger className={styles.patch} />
      )}
      <svg viewBox="0 0 320 200" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
          <mask id={maskId} maskUnits="userSpaceOnUse" x="-10" y="-10" width="340" height="220">
            <path className={styles.draw} d={EDGE} pathLength={1} />
          </mask>
        </defs>
        <path className={styles.binding} d={EDGE} mask={`url(#${maskId})`} />
      </svg>
      {p.dateFinished && (
        <div className={styles.label} aria-hidden="true">
          Finished
          <small>{formatDay(p.dateFinished, { withYear: true })}</small>
        </div>
      )}
    </div>
  )
}
