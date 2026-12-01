import { useMemo } from 'react'
import { Link } from 'react-router'
import { projectDatesText, projectSummary, stillNeedText } from '../../lib/projectText'
import { PROJECT_TYPES } from '../../lib/projectTypes'
import { progressText } from '../../lib/stash'
import { projectSwatches } from '../../lib/swatches'
import type { Project } from '../../types/projects'
import { Patchwork } from '../Patchwork'
import { ProgressBar } from './ProgressBar'
import { StatusPill } from './StatusPill'
import styles from './ProjectCard.module.css'

/**
 * One project (prototype `.pcard`): a short patchwork strip of its fabrics, the type and status,
 * the name and dates; ongoing projects add how many items have fabric and what's still needed.
 * The whole card opens the project.
 */
export function ProjectCard({ project: p }: { project: Project }) {
  const { swatches, background } = useMemo(() => projectSwatches(p.components), [p.components])
  const ongoing = p.status !== 'finished'

  return (
    <Link to={`/projects/${p.id}`} className={styles.link} aria-label={projectSummary(p)}>
      <article className={styles.card}>
        <div className={styles.picture}>
          <Patchwork swatches={swatches} background={background} cols={10} rows={2} />
        </div>
        <div className={styles.body}>
          <div className={styles.row}>
            <span className={styles.type}>{PROJECT_TYPES[p.type].label}</span>
            <StatusPill status={p.status} />
          </div>
          <h2 className={styles.name}>{p.name}</h2>
          <p className={styles.dates}>{projectDatesText(p)}</p>
          {ongoing && p.progress.total > 0 && (
            <>
              <ProgressBar {...p.progress} />
              <p className={styles.need}>{progressText(p.progress)}</p>
              {p.stillNeedLabels.length ? (
                <p className={styles.need}>
                  <b>Still need:</b> {stillNeedText(p.stillNeedLabels)}
                </p>
              ) : (
                <p className={`${styles.need} ${styles.ready}`}>Everything is ready</p>
              )}
            </>
          )}
        </div>
      </article>
    </Link>
  )
}
