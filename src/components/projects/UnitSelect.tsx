import type { QtyUnit } from '../../types/fabrics'
import styles from './ComponentRow.module.css'

const UNITS: QtyUnit[] = ['yards', 'precuts', 'each']

interface UnitSelectProps {
  id: string
  /** What the unit is for, read aloud: "Unit for backing". */
  label: string
  value: QtyUnit
  onChange: (unit: QtyUnit) => void
}

/** yards / precuts / each, next to an item's amount (prototype `unitSelect`). */
export function UnitSelect({ id, label, value, onChange }: UnitSelectProps) {
  return (
    <select
      id={id}
      className={styles.unit}
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as QtyUnit)}
    >
      {UNITS.map((unit) => (
        <option key={unit} value={unit}>
          {unit}
        </option>
      ))}
    </select>
  )
}
