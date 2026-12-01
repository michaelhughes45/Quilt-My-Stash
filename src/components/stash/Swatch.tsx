import { swatchCss, swatchForId } from '../../lib/swatches'
import styles from './Swatch.module.css'

interface SwatchProps {
  /** The fabric's id: the same fabric always gets the same pattern and colours. */
  fabricId: string
  size?: 'card' | 'row'
}

/** A fabric's generated swatch. Decorative: the fabric's name is always next to it. */
export function Swatch({ fabricId, size = 'card' }: SwatchProps) {
  return <span className={`${styles.swatch} ${styles[size]}`} style={swatchCss(swatchForId(fabricId))} aria-hidden="true" />
}
