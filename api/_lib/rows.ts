import { qtyEquals, roundQty } from '../../src/lib/fractions.js'
import type { Category, CategoryRef, Fabric, FabricKind } from '../../src/types/fabrics.js'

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

/** A fabric as the fabric queries select it (`api/_lib/fabricQueries.ts`). */
export interface FabricRow {
  id: string
  kind: FabricKind
  precut_type: string | null
  name: string | null
  fabric_type: string | null
  qty: string | number
  collection: string | null
  maker: string | null
  notes: string | null
  /** Selected as `date_added::text`, so it is already `YYYY-MM-DD`. */
  date_added: string
  updated_at: Date | string
  categories: CategoryRef[] | null
  /** From fabric_summary once projects exist (spec 13); missing until then. */
  spoken_for?: string | number | null
  project_names?: string[] | null
}

export interface CategoryRow {
  id: string
  name: string
  fabric_count: number | string
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

export function toFabric(row: FabricRow): Fabric {
  const qty = toQty(row.qty)
  const spokenFor = row.spoken_for == null ? 0 : toQty(row.spoken_for)
  const available = roundQty(qty - spokenFor)
  return {
    id: row.id,
    kind: row.kind,
    precutType: row.precut_type,
    name: row.name,
    fabricType: row.fabric_type,
    qty,
    collection: row.collection,
    maker: row.maker,
    notes: row.notes,
    dateAdded: row.date_added,
    categories: row.categories ?? [],
    spokenFor,
    projectNames: row.project_names ?? [],
    available,
    overCommitted: spokenFor > qty && !qtyEquals(spokenFor, qty),
    updatedAt: toIso(row.updated_at),
  }
}

export function toCategory(row: CategoryRow): Category {
  return { id: row.id, name: row.name, fabricCount: Number(row.fabric_count) }
}
