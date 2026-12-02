import type { FinishReportLine } from '../../types/projects'
import styles from './FinishReport.module.css'

/** "What changed in your stash" (prototype `ul.report`): one sentence per line, used-up fabric tinted amber, freed items red. */
export function FinishReport({ lines }: { lines: readonly FinishReportLine[] }) {
  return (
    <ul className={styles.report}>
      {lines.length === 0 ? (
        <li>Nothing. No stash fabric was set aside.</li>
      ) : (
        lines.map((line, i) => (
          <li key={i} className={line.tone === 'used' ? undefined : styles[line.tone]}>
            {line.text}
          </li>
        ))
      )}
    </ul>
  )
}

/** The Finish sheet's preview lines: "2 yd of Navy flannel → 1 yd left". */
export function FinishPreview({ lines }: { lines: readonly { text: string; gone: boolean }[] }) {
  return (
    <ul className={styles.report}>
      {lines.map((line, i) => (
        <li key={i} className={line.gone ? styles.gone : undefined}>
          {line.text}
        </li>
      ))}
    </ul>
  )
}
