import { useState } from 'react'
import { formatQtyUnit } from '../../lib/fractions'
import { FAN_SIZE, FAN_START, SAMPLE_FABRICS } from '../../lib/sampleData'
import { swatchCss } from '../../lib/swatches'
import { PeekCard } from './PeekCard'
import styles from './PeekStash.module.css'

const FAN = SAMPLE_FABRICS.slice(0, FAN_SIZE)

/** "Every fabric you own": a fan of swatches. Tapping one lifts it and says how much there is. */
export function PeekStash() {
  const [picked, setPicked] = useState(FAN_START)
  const f = FAN[picked]
  const amount = (n: number) => formatQtyUnit(n, f.unit, f.itemName)

  const fan = (
    <div className={styles.fan} role="group" aria-label="Sample fabrics">
      {FAN.map((x, i) => (
        <button
          key={x.title}
          type="button"
          className={styles.swatch}
          style={swatchCss(x.swatch)}
          aria-label={x.title}
          aria-pressed={i === picked}
          onClick={() => setPicked(i)}
        />
      ))}
    </div>
  )

  return (
    <PeekCard title="Every fabric you own" picture={fan}>
      <span aria-live="polite">
        <b>{f.title}:</b> {amount(f.qty)}, {amount(f.free)} free.
      </span>{' '}
      Tap another fabric.
    </PeekCard>
  )
}
