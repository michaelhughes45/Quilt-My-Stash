import { SAMPLE_NOTE } from '../../lib/sampleData'
import { PeekCard } from './PeekCard'
import styles from './PeekNotes.module.css'

/** "Photos and notes": one of Mom's quilt photos with a note. */
export function PeekNotes() {
  const picture = <img className={styles.photo} src="/images/quilt-triangles.jpg" alt="A finished quilt" loading="lazy" decoding="async" />
  return (
    <PeekCard title="Photos and notes" picture={picture}>
      <b>
        {SAMPLE_NOTE.project}, finished {SAMPLE_NOTE.finished}.
      </b>{' '}
      <i>“{SAMPLE_NOTE.note}”</i>
    </PeekCard>
  )
}
