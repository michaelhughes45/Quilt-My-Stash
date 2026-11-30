import { roundQty } from '../../src/lib/fractions.js'

/**
 * `numeric` columns arrive from the driver as strings ("1.500"). Convert them here, once, before
 * any math. Throws on anything that isn't a finite number.
 */
export function toQty(value: string | number): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (typeof value === 'string' && value.trim() === '') throw new Error('Empty quantity from the database')
  if (!Number.isFinite(n)) throw new Error(`Bad quantity from the database: ${String(value)}`)
  return roundQty(n)
}

/** `toQty` for nullable columns (`qty_needed`, `qty_deducted`). */
export function toQtyOrNull(value: string | number | null): number | null {
  return value === null ? null : toQty(value)
}
