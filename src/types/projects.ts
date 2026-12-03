import type { ComponentKey, ProjectType } from '../lib/projectTypes.js'
import type { Fabric, QtyUnit } from './fabrics.js'

export type { ComponentKey, ProjectType }

export type ProjectStatus = 'planned' | 'in_progress' | 'finished'

/** Fabric set aside for one item. `qty` is in the fabric's own unit (packs or yards). */
export interface Allocation {
  id: string
  /** Null once the fabric has been deleted (finished projects keep the row as history). */
  fabricId: string | null
  qty: number
  /** How much Finish took out of the stash (spec 17). */
  qtyDeducted: number | null
  /** The fabric's name at Finish, kept after the fabric is gone ("Charm Pack · Laguna Sunrise"). */
  fabricSnapshot: string | null
}

/** One item of a project (backing, binding, ...). */
export interface ProjectComponent {
  id: string
  component: ComponentKey
  /** Only for "other": what it is ("Handles"). */
  label: string | null
  required: boolean
  unit: QtyUnit
  /** Null = she hasn't filled in the amount yet. */
  qtyNeeded: number | null
  sortOrder: number
  allocations: Allocation[]
}

/** GET /api/projects: one project card, with its items so the shopping list needs no other request. */
export interface Project {
  id: string
  name: string
  type: ProjectType
  status: ProjectStatus
  finishedSize: string
  blockSize: string | null
  dateStarted: string | null
  dateFinished: string | null
  components: ProjectComponent[]
  /** "4 of 6 items have fabric". */
  progress: { covered: number; total: number }
  /** Items not yet covered ("Backing", "Binding"). */
  stillNeedLabels: string[]
  /** Each word in its notes once, lower case (capped), so the Projects search can find words in notes. */
  noteText: string
  /** The photo shown on the card and at the top of the project page; null = the patchwork picture. */
  mainImageId: string | null
  createdAt: string
  updatedAt: string
}

/** GET /api/projects?id= and every project, item or fabric-assignment write: the project plus the fabrics it uses. */
export interface ProjectDetail extends Project {
  /** Each fabric set aside for this project, with its stash totals (spoken for across all projects). */
  fabrics: Fabric[]
  /** Its photos, oldest first. Each is loaded from `photoSrc(id)`. */
  images: ProjectImage[]
}

/** One photo of a project. The file itself stays in the private Blob store. */
export interface ProjectImage {
  id: string
  caption: string | null
  /** Added from "Add a photo of the finished quilt?" */
  isCompletedPhoto: boolean
  createdAt: string
}

/** One line of "What changed in your stash" after Finish. */
export interface FinishReportLine {
  /** `used`: some is left · `gone`: used up and off the stash · `moved`: another project's item is back on Still needed. */
  tone: 'used' | 'gone' | 'moved'
  text: string
}

/** POST /api/projects?id=&action=finish: the finished project and "What changed in your stash". */
export interface FinishResult {
  project: ProjectDetail
  report: FinishReportLine[]
}
