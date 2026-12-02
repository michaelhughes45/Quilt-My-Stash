// Finish project (PLAN.md "Spoken-for vs. stash deduction", prototype `finishProject` / `finishPreview`).
// Pure: the API runs the plan inside one transaction, and the Finish sheet uses it for its preview.

import type { Fabric } from '../types/fabrics.js'
import type { Allocation, FinishReportLine, ProjectComponent } from '../types/projects.js'
import { fabricLabel, fabricQty, fabricSnapshot, fabricTitle } from './fabricText.js'
import { isPositive, roundQty } from './fractions.js'
import { componentLabel } from './projectTypes.js'
import { SHOWS_AS_ZERO } from './stash.js'

export type { FinishReportLine }

/** What the plan needs to know about a fabric. */
export type FinishFabric = Pick<Fabric, 'id' | 'kind' | 'precutType' | 'name' | 'fabricType' | 'collection' | 'maker' | 'qty'>

/** The project being finished: its items, in page order, with their fabric. */
export interface FinishProject {
  components: readonly (Pick<ProjectComponent, 'component' | 'label'> & {
    allocations: readonly Pick<Allocation, 'id' | 'fabricId' | 'qty' | 'qtyDeducted'>[]
  })[]
}

/** Fabric set aside (and not yet taken out) for an item of another unfinished project. */
export interface OtherAllocation {
  id: string
  fabricId: string
  projectId: string
  projectName: string
  component: ProjectComponent['component']
  label: string | null
}

/** One allocation taken out of the stash. */
export interface FinishStep {
  allocationId: string
  fabric: FinishFabric
  /** Taken out now (never more than what was left of the fabric). */
  taken: number
  /** What's left of the fabric after this step (0 = used up). */
  left: number
  /** More was set aside than was left, so only what was there came out. */
  short: boolean
  /** The allocation's new `qty_deducted` (what earlier finishes took, plus this). */
  qtyDeducted: number
  /** Saved on the allocation: "Charm Pack · Laguna Sunrise". */
  snapshot: string
}

export interface FinishPlan {
  steps: FinishStep[]
  /** New amounts for the fabrics that still have some left. */
  fabricUpdates: { id: string; qty: number }[]
  /** Fabrics used up: deleted from the stash. */
  deleteFabricIds: string[]
  /** Other projects' allocations of the deleted fabrics: removed. */
  removeAllocations: OtherAllocation[]
  /** Other projects that lost fabric (their `updated_at` is touched). */
  touchProjectIds: string[]
  /** "What changed in your stash", one sentence per line. */
  report: FinishReportLine[]
}

/**
 * Works out what Finish does. Each allocation, in item order, takes `min(set aside, what's left)`
 * from its fabric, so two items using the same fabric take in turn from what's left and the stash
 * never goes below 0. An allocation an earlier finish already took (the project was moved back
 * to in progress) only takes what was added since. A remainder too small to show (under 1/16)
 * counts as used up. Used-up fabrics are deleted, and their allocations on other unfinished
 * projects are removed. `otherAllocations` must not include this project's own.
 */
export function planFinish(project: FinishProject, fabrics: readonly FinishFabric[], otherAllocations: readonly OtherAllocation[]): FinishPlan {
  const byId = new Map(fabrics.map((f) => [f.id, f]))
  const left = new Map(fabrics.map((f) => [f.id, f.qty]))
  const steps: FinishStep[] = []

  for (const item of project.components)
    for (const a of item.allocations) {
      const fabric = a.fabricId ? byId.get(a.fabricId) : undefined
      if (!fabric) continue
      const already = a.qtyDeducted ?? 0
      const want = roundQty(a.qty - already)
      if (!isPositive(want)) continue
      const have = left.get(fabric.id) ?? 0
      const taken = roundQty(Math.max(0, Math.min(want, have)))
      let rest = roundQty(have - taken)
      if (rest < SHOWS_AS_ZERO) rest = 0
      left.set(fabric.id, rest)
      steps.push({
        allocationId: a.id,
        fabric,
        taken,
        left: rest,
        short: isPositive(want - taken),
        qtyDeducted: roundQty(already + taken),
        snapshot: fabricSnapshot(fabric),
      })
    }

  const touched = [...new Set(steps.map((s) => s.fabric.id))]
  const deleteFabricIds = touched.filter((id) => left.get(id) === 0)
  const gone = new Set(deleteFabricIds)
  const fabricUpdates = touched.filter((id) => !gone.has(id)).map((id) => ({ id, qty: left.get(id) ?? 0 }))
  const removeAllocations = otherAllocations.filter((o) => gone.has(o.fabricId))

  const report: FinishReportLine[] = steps.map(stepLine)
  for (const o of removeAllocations) {
    const fabric = byId.get(o.fabricId)
    if (!fabric) continue
    report.push({
      tone: 'moved',
      text: `${fabricLabel(fabric)} was also set aside for ${o.projectName} (${componentLabel(o).toLowerCase()}). That item is back on Still needed.`,
    })
  }

  return {
    steps,
    fabricUpdates,
    deleteFabricIds,
    removeAllocations,
    touchProjectIds: [...new Set(removeAllocations.map((o) => o.projectId))],
    report,
  }
}

/** "Used 1 ½ yd of Navy flannel. 1 ½ yd left." or "… All used up, so it's off your stash." */
function stepLine({ fabric, taken, left }: FinishStep): FinishReportLine {
  const label = fabricLabel(fabric)
  if (!isPositive(taken)) return { tone: 'gone', text: `There was none of ${label} left, so it's off your stash.` }
  const used = `Used ${fabricQty(fabric, taken)} of ${label}.`
  if (left === 0) return { tone: 'gone', text: `${used} All used up, so it's off your stash.` }
  return { tone: 'used', text: `${used} ${fabricQty(fabric, left)} left.` }
}

/** For the Finish sheet: "2 yd of Navy flannel → 1 yd left" or "… → used up, removed from stash". */
export function previewLine({ fabric, taken, left }: FinishStep): { text: string; gone: boolean } {
  const end = left === 0 ? 'used up, removed from stash' : `${fabricQty(fabric, left)} left`
  return { text: `${fabricQty(fabric, taken)} of ${fabricLabel(fabric)} → ${end}`, gone: left === 0 }
}

/**
 * For the Finish sheet: one sentence per fabric this project set aside more of than she has,
 * "Red gingham: you only have ¾ yd, so only that much comes out."
 */
export function shortLines(plan: Pick<FinishPlan, 'steps'>): string[] {
  const seen = new Set<string>()
  const lines: string[] = []
  for (const s of plan.steps) {
    if (!s.short || seen.has(s.fabric.id)) continue
    seen.add(s.fabric.id)
    lines.push(`${fabricTitle(s.fabric)}: you only have ${fabricQty(s.fabric, s.fabric.qty)}, so only that much comes out.`)
  }
  return lines
}
