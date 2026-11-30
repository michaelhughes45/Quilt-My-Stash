/** precut = a whole-number count of packs; yardage = yards (fractions allowed). */
export type FabricKind = 'precut' | 'yardage'

/** A project component's unit. A fabric's unit comes from its kind (`unitFor` in fractions.ts). */
export type QtyUnit = 'yards' | 'precuts' | 'each'

/** A category as it appears on a fabric. */
export interface CategoryRef {
  id: string
  name: string
}

/** GET /api/categories: a category with how many fabrics use it. */
export interface Category extends CategoryRef {
  fabricCount: number
}

/** One fabric as the API returns it. Quantities are plain numbers; dates are `YYYY-MM-DD`. */
export interface Fabric {
  id: string
  kind: FabricKind
  /** Jelly Roll, Charm Pack, ... or a custom value. Precuts only. */
  precutType: string | null
  /** Description, mainly for yardage ("Navy flannel"). */
  name: string | null
  fabricType: string | null
  qty: number
  collection: string | null
  maker: string | null
  notes: string | null
  dateAdded: string
  categories: CategoryRef[]
  /** Assigned to unfinished projects. Can be more than `qty`. 0 until projects exist (spec 13). */
  spokenFor: number
  /** Unfinished projects using this fabric. */
  projectNames: string[]
  /** qty − spokenFor (negative when short). */
  available: number
  /** Spoken for is more than she has (shown as "short" in the UI). */
  overCommitted: boolean
  /** ISO timestamp of the last change. */
  updatedAt: string
}
