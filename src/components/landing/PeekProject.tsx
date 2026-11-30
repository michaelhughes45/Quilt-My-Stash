import type { CSSProperties } from 'react'
import { SAMPLE_PROJECT as P } from '../../lib/sampleData'
import { Patchwork } from '../Patchwork'
import { PeekCard } from './PeekCard'
import styles from './PeekProject.module.css'

/** "Plan your quilts": a patchwork of the project's fabrics with a progress bar that fills in. */
export function PeekProject() {
  const share = P.covered / P.total
  const picture = (
    <>
      <Patchwork swatches={P.swatches} cols={8} rows={4} background={P.background} className={styles.patch} />
      <div className={styles.band}>
        <div className={styles.bar} aria-hidden="true">
          <i style={{ '--share': share } as CSSProperties} />
        </div>
        <b>
          {P.covered} of {P.total}
        </b>
      </div>
    </>
  )

  return (
    <PeekCard title="Plan your quilts" picture={picture}>
      <b>{P.name}</b> has fabric for {P.covered} of {P.total} items. Still needs {P.stillNeeds.join(' and ')}.
    </PeekCard>
  )
}
