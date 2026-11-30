import { SAMPLE_FABRICS } from '../../lib/sampleData'
import { PRESET_SWATCHES, swatchCss } from '../../lib/swatches'
import styles from './Bunting.module.css'

const FLAGS = 13
/** How far the string dips in the middle, in px. */
const SAG = 22
const SWATCHES = [...SAMPLE_FABRICS.map((f) => f.swatch), ...PRESET_SWATCHES]

/**
 * A string of fabric flags across the top of the hero. The string sags as a curve and each flag
 * hangs from the point on it above: y = 4 · sag · t · (1 − t).
 */
export function Bunting() {
  return (
    <div className={styles.bunting} aria-hidden="true">
      <svg viewBox={`0 0 100 ${SAG * 2}`} preserveAspectRatio="none" style={{ height: SAG * 2 }}>
        <path d={`M0 1 Q50 ${SAG * 2 + 1} 100 1`} />
      </svg>
      {Array.from({ length: FLAGS }, (_, i) => {
        const t = (i + 0.5) / FLAGS
        const y = 4 * SAG * t * (1 - t)
        return (
          <span
            key={i}
            className={styles.flag}
            style={{
              ...swatchCss(SWATCHES[i % SWATCHES.length]),
              left: `${(t * 100).toFixed(2)}%`,
              top: `${(y + 2).toFixed(1)}px`,
              animationDelay: `${(i * 0.07).toFixed(2)}s`,
            }}
          />
        )
      })}
    </div>
  )
}
