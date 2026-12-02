import { useMemo } from 'react'
import { formatDay } from '../../lib/dates'
import { projectSummaryParts } from '../../lib/projectPage'
import { PROJECT_TYPES } from '../../lib/projectTypes'
import { projectSwatches } from '../../lib/swatches'
import type { ProjectDetail } from '../../types/projects'
import { CheckIcon, EditIcon } from '../icons'
import { Patchwork } from '../Patchwork'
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
}

const day = (d: string | null) => (d ? formatDay(d, { withYear: true }) : '—')

/** The top of the project page (prototype `.hero` + `.info`): picture, name, status, Start, facts and the summary. */
export function ProjectInfo({ project: p, onStart, starting, onEdit, onFinish, onReopen, busy }: ProjectInfoProps) {
  const { swatches, background } = useMemo(() => projectSwatches(p.components), [p.components])
  const type = PROJECT_TYPES[p.type]
  const summary = projectSummaryParts(p)

  return (
    <>
      {/* Photos come in spec 19; until then her fabrics make the picture. */}
      <div className={styles.hero}>
        <Patchwork swatches={swatches} background={background} cols={8} rows={6} className={styles.patch} />
      </div>
      <div className={`card ${styles.info}`}>
        <div className={styles.row}>
          <span className={styles.type}>{type.label}</span>
          <StatusPill status={p.status} />
        </div>
        <h1 className={styles.name}>{p.name}</h1>
        <div className={styles.buttons}>
          {p.status === 'planned' && (
            <button type="button" className="btn primary" onClick={onStart} disabled={starting}>
              {starting ? 'Starting…' : 'Start project'}
            </button>
          )}
          {p.status === 'in_progress' && (
            <button type="button" className="btn thread" onClick={onFinish} disabled={busy}>
              <CheckIcon /> Finish project
            </button>
          )}
          {p.status === 'finished' && (
            <button type="button" className="btn" onClick={onReopen} disabled={busy}>
              Move back to in progress
            </button>
          )}
          <button type="button" className="btn" onClick={onEdit} disabled={starting || busy}>
            <EditIcon /> Edit info
          </button>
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
