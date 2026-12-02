import { qtyEquals, roundQty } from '../../src/lib/fractions.js'
import type { ComponentKey, ProjectType } from '../../src/lib/projectTypes.js'
import { projectProgress, stillNeedLabels } from '../../src/lib/stash.js'
import type { Category, CategoryRef, Fabric, FabricKind, QtyUnit } from '../../src/types/fabrics.js'
import type { Note } from '../../src/types/notes.js'
import type { Allocation, Project, ProjectComponent, ProjectImage, ProjectStatus } from '../../src/types/projects.js'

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
  /** From fabric_summary: set aside for unfinished projects, and their names. */
  spoken_for: string | number | null
  project_names: string[] | null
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

/** An allocation as `json_build_object` returns it (numerics arrive as JSON numbers or strings). */
export interface AllocationRow {
  id: string
  fabric_id: string | null
  qty: string | number
  qty_deducted: string | number | null
  fabric_snapshot: string | null
}

export interface ComponentRow {
  id: string
  component: ComponentKey
  label: string | null
  required: boolean
  unit: QtyUnit
  qty_needed: string | number | null
  sort_order: number
  allocations: AllocationRow[] | null
}

/** A project as the project queries select it (`api/_lib/projectQueries.ts`). */
export interface ProjectRow {
  id: string
  name: string
  type: ProjectType
  status: ProjectStatus
  finished_size: string
  block_size: string | null
  /** Dates selected as `::text`, so already `YYYY-MM-DD`. */
  date_started: string | null
  date_finished: string | null
  created_at: Date | string
  updated_at: Date | string
  components: ComponentRow[] | null
  /** Every note's text, newest first, for the Projects search. */
  note_text?: string | null
  main_image_id?: string | null
}

function toAllocation(row: AllocationRow): Allocation {
  return {
    id: row.id,
    fabricId: row.fabric_id,
    qty: toQty(row.qty),
    qtyDeducted: toQtyOrNull(row.qty_deducted),
    fabricSnapshot: row.fabric_snapshot,
  }
}

function toComponent(row: ComponentRow): ProjectComponent {
  return {
    id: row.id,
    component: row.component,
    label: row.label,
    required: row.required,
    unit: row.unit,
    qtyNeeded: toQtyOrNull(row.qty_needed),
    sortOrder: row.sort_order,
    allocations: (row.allocations ?? []).map(toAllocation),
  }
}

export function toProject(row: ProjectRow): Project {
  const components = (row.components ?? []).map(toComponent)
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    status: row.status,
    finishedSize: row.finished_size,
    blockSize: row.block_size,
    dateStarted: row.date_started,
    dateFinished: row.date_finished,
    components,
    progress: projectProgress(components),
    stillNeedLabels: stillNeedLabels(components),
    noteText: row.note_text ?? '',
    mainImageId: row.main_image_id ?? null,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  }
}

export interface NoteRow {
  id: string
  project_id: string
  body: string
  created_at: Date | string
  updated_at: Date | string
}

export function toNote(row: NoteRow): Note {
  return {
    id: row.id,
    projectId: row.project_id,
    body: row.body,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  }
}

export interface ImageRow {
  id: string
  caption: string | null
  is_completed_photo: boolean
  created_at: Date | string
}

export function toImage(row: ImageRow): ProjectImage {
  return {
    id: row.id,
    caption: row.caption,
    isCompletedPhoto: row.is_completed_photo,
    createdAt: toIso(row.created_at),
  }
}
