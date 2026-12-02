// The optimistic changes on the project page: what the screen shows straight away when she sets
// fabric aside, changes an amount or puts fabric back, before the server answers. Pure, so the
// math is tested; the hooks put the results in the query cache and put the old values back on failure.

import type { Fabric } from '../types/fabrics'
import type { ProjectDetail } from '../types/projects'
import { QTY_EPSILON, roundQty } from './fractions'
import { projectProgress, stillNeedLabels } from './stash'

export type AllocationChange =
  | { type: 'add'; componentId: string; fabricId: string; qty: number; tempId: string }
  | { type: 'set'; allocationId: string; qty: number }
  | { type: 'remove'; allocationId: string }

/** A temporary id for fabric set aside but not saved yet ("Change" waits for the real one). */
export const TEMP_ID_PREFIX = 'new-'

export function isTempId(id: string): boolean {
  return id.startsWith(TEMP_ID_PREFIX)
}

/** The card numbers worked out again from the items: "3 of 5 items have fabric", "Still need: …". */
function withTotals(detail: ProjectDetail): ProjectDetail {
  return { ...detail, progress: projectProgress(detail.components), stillNeedLabels: stillNeedLabels(detail.components) }
}

/** Whether the project still has any of this fabric set aside. */
export function usesFabric(detail: Pick<ProjectDetail, 'components'>, fabricId: string): boolean {
  return detail.components.some((c) => c.allocations.some((a) => a.fabricId === fabricId))
}

/** Which fabric an allocation is, and how much is set aside now. */
function findAllocation(detail: ProjectDetail, id: string) {
  for (const c of detail.components) {
    const a = c.allocations.find((x) => x.id === id)
    if (a) return a
  }
  return undefined
}

/**
 * The project with the change made, the fabric it touched and by how much its spoken-for moves.
 * Null when the item or allocation isn't there (the page is out of date: the server decides).
 * Setting aside a fabric the item already has adds to it, like the server.
 */
export function applyAllocationChange(
  detail: ProjectDetail,
  change: AllocationChange,
): { detail: ProjectDetail; fabricId: string; delta: number } | null {
  if (change.type === 'add') {
    if (!detail.components.some((c) => c.id === change.componentId)) return null
    const components = detail.components.map((c) => {
      if (c.id !== change.componentId) return c
      const same = c.allocations.find((a) => a.fabricId === change.fabricId)
      const allocations = same
        ? c.allocations.map((a) => (a === same ? { ...a, qty: roundQty(a.qty + change.qty) } : a))
        : [...c.allocations, { id: change.tempId, fabricId: change.fabricId, qty: change.qty, qtyDeducted: null, fabricSnapshot: null }]
      return { ...c, allocations }
    })
    return { detail: withTotals({ ...detail, components }), fabricId: change.fabricId, delta: change.qty }
  }

  const found = findAllocation(detail, change.allocationId)
  if (!found?.fabricId) return null
  const delta = change.type === 'set' ? roundQty(change.qty - found.qty) : -found.qty
  const components = detail.components.map((c) => ({
    ...c,
    allocations:
      change.type === 'set'
        ? c.allocations.map((a) => (a.id === change.allocationId ? { ...a, qty: change.qty } : a))
        : c.allocations.filter((a) => a.id !== change.allocationId),
  }))
  return { detail: withTotals({ ...detail, components }), fabricId: found.fabricId, delta }
}

/**
 * A fabric's totals after `delta` more (or less) is set aside for this project. `stillUsed` says
 * whether the project still has some of it, for the list of project names on the fabric.
 */
export function adjustFabric(f: Fabric, delta: number, projectName: string, stillUsed: boolean): Fabric {
  const spokenFor = Math.max(0, roundQty(f.spokenFor + delta))
  const has = f.projectNames.includes(projectName)
  let projectNames = f.projectNames
  if (stillUsed && !has) projectNames = [...f.projectNames, projectName].sort((a, b) => a.localeCompare(b))
  if (!stillUsed && has) projectNames = f.projectNames.filter((n) => n !== projectName)
  return {
    ...f,
    spokenFor,
    available: roundQty(f.qty - spokenFor),
    overCommitted: spokenFor > f.qty + QTY_EPSILON,
    projectNames,
  }
}

/**
 * Everything one change does to the cache: the project (with its fabric's new totals, and the
 * fabric added to its list the first time it's used) and the stash list. `stashFabric` is the
 * fabric from the stash list, used when the project doesn't have it yet.
 */
export function optimisticChange(
  detail: ProjectDetail,
  fabrics: readonly Fabric[] | undefined,
  change: AllocationChange,
): { detail: ProjectDetail; fabrics: Fabric[] | undefined } | null {
  const result = applyAllocationChange(detail, change)
  if (!result) return null
  const { fabricId, delta } = result
  const stillUsed = usesFabric(result.detail, fabricId)
  const adjust = (f: Fabric) => (f.id === fabricId ? adjustFabric(f, delta, detail.name, stillUsed) : f)

  let projectFabrics = result.detail.fabrics.map(adjust)
  const fromStash = fabrics?.find((f) => f.id === fabricId)
  if (!projectFabrics.some((f) => f.id === fabricId) && fromStash) projectFabrics = [...projectFabrics, adjust(fromStash)]
  if (!stillUsed) projectFabrics = projectFabrics.filter((f) => f.id !== fabricId)

  return {
    detail: { ...result.detail, fabrics: projectFabrics },
    fabrics: fabrics?.map(adjust),
  }
}

/**
 * The copy of the project to keep when a server answer arrives: the answer, unless the cache already
 * holds a newer one (two changes sent close together can answer out of order).
 */
export function newerDetail(current: ProjectDetail | undefined, answer: ProjectDetail): ProjectDetail {
  if (current && current.id === answer.id && Date.parse(current.updatedAt) > Date.parse(answer.updatedAt)) return current
  return answer
}
