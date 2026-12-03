import { useMemo } from 'react'
import type { UploadStage } from '../../hooks/usePhotos'
import { useOnline } from '../../hooks/useOnline'
import { formatDay } from '../../lib/dates'
import { LIMITS } from '../../lib/limits'
import { photoSrc } from '../../lib/photos'
import { projectSummaryParts } from '../../lib/projectPage'
import { PROJECT_TYPES } from '../../lib/projectTypes'
import { projectSwatches } from '../../lib/swatches'
import type { ProjectDetail } from '../../types/projects'
import { CameraIcon, CheckIcon, EditIcon } from '../icons'
import { NeedsConnection } from '../OfflineBanner'
import { Patchwork } from '../Patchwork'
import { PhotoInput } from '../PhotoInput'
import { StatusPill } from './StatusPill'
import styles from './ProjectInfo.module.css'

interface ProjectInfoProps {
  project: ProjectDetail
  onStart: () => void
  starting: boolean
  onEdit: () => void
  /** In progress: "Finish project" (asks first). */
  onFinish: () => void
  /** Finished: "Move back to in progress" (asks first). */
  onReopen: () => void
  /** A finish or move back is being saved. */
  busy: boolean
  /** "Add photo" / "Change photo" on the picture: the new photo becomes the main one. */
  onAddPhoto: (file: File) => void
  photoStage: UploadStage
}

const day = (d: string | null) => (d ? formatDay(d, { withYear: true }) : '—')

/** The top of the project page (prototype `.hero` + `.info`): picture, name, status, Start, facts and the summary. */
export function ProjectInfo({ project: p, onStart, starting, onEdit, onFinish, onReopen, busy, onAddPhoto, photoStage }: ProjectInfoProps) {
  const { swatches, background } = useMemo(() => projectSwatches(p.components), [p.components])
  const type = PROJECT_TYPES[p.type]
  const summary = projectSummaryParts(p)
  const online = useOnline()

  return (
    <>
      {/* The main photo, or her fabrics as a patchwork until there is one. */}
      <div className={styles.hero}>
        {p.mainImageId ? (
          <img src={photoSrc(p.mainImageId)} alt={p.name} fetchPriority="high" decoding="async" className={styles.photo} />
        ) : (
          <Patchwork swatches={swatches} background={background} cols={8} rows={6} className={styles.patch} />
        )}
        {(p.images.length < LIMITS.photosPerProject || photoStage.step !== 'idle') && (
          <PhotoInput
            className={`btn ${styles.changePhoto}`}
            disabled={photoStage.step !== 'idle' || !online}
            onFile={onAddPhoto}
          >
            <CameraIcon /> {photoStage.step === 'idle' ? (p.mainImageId ? 'Change photo' : 'Add photo') : 'Adding photo…'}
          </PhotoInput>
        )}
      </div>
      <div className={`card ${styles.info}`}>
        <div className={styles.row}>
          <span className={styles.type}>{type.label}</span>
          <StatusPill status={p.status} />
        </div>
        <h1 className={styles.name}>{p.name}</h1>
        <div className={styles.buttons}>
          {p.status === 'planned' && (
            <button type="button" className="btn primary" onClick={onStart} disabled={starting || !online}>
              {starting ? 'Starting…' : 'Start project'}
            </button>
          )}
          {p.status === 'in_progress' && (
            <button type="button" className="btn thread" onClick={onFinish} disabled={busy || !online}>
              <CheckIcon /> Finish project
            </button>
          )}
          {p.status === 'finished' && (
            <button type="button" className="btn" onClick={onReopen} disabled={busy || !online}>
              Move back to in progress
            </button>
          )}
          <button type="button" className="btn" onClick={onEdit} disabled={starting || busy || !online}>
            <EditIcon /> Edit info
          </button>
          <NeedsConnection />
        </div>
        <dl className={styles.facts}>
          <div>
            <dt>Started</dt>
            <dd>{day(p.dateStarted)}</dd>
          </div>
          <div>
            <dt>Finished</dt>
            <dd>{day(p.dateFinished)}</dd>
          </div>
          <div>
            <dt>Finished size</dt>
            <dd>{p.finishedSize || '—'}</dd>
          </div>
          {type.blockSize && (
            <div>
              <dt>Block size</dt>
              <dd>{p.blockSize || '—'}</dd>
            </div>
          )}
        </dl>
        <p className={styles.summary}>
          {summary.finished ? (
            summary.text
          ) : (
            <>
              <b>Needs:</b> {summary.needs} · <b>Have:</b> {summary.have}
            </>
          )}
        </p>
      </div>
    </>
  )
}
