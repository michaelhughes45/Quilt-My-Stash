// The words and lists on the project page (prototype `pageProject`, `pickerSheet`, `pickRows`, `pickWarn`).

import type { Fabric, QtyUnit } from '../types/fabrics'
import type { Allocation, ProjectComponent, ProjectDetail } from '../types/projects'
import { formatDuration } from './dates'
import { fabricQty } from './fabricText'
import { filterFabrics, NO_FABRIC_FILTERS } from './filters'
import { qtyToText } from './fabricDraft'
import { formatQtyUnit, isPositive, isWholeNumber, parseQty, QTY_EPSILON, roundQty } from './fractions'
import { componentLabel } from './projectTypes'
import { assignedQty, hasAmount, isCovered, stillNeed } from './stash'

type Item = Pick<ProjectComponent, 'component' | 'label' | 'unit' | 'qtyNeeded' | 'allocations'>

/**
 * An item's amount in its own unit: "1 ½ yd", "2 precuts", "1 zipper" (prototype `unitQty`, with
 * the item's name for things counted one by one).
 */
export function itemQty(c: Pick<Item, 'component' | 'label' | 'unit'>, n: number): string {
  if (c.unit === 'yards') return formatQtyUnit(n, 'yards')
  if (c.unit === 'precuts') return formatQtyUnit(n, 'precuts', 'precut')
  return formatQtyUnit(n, 'each', componentLabel(c).toLowerCase())
}

/** The items on Still needed: not fully covered, including those with no amount yet. */
export function stillNeededItems<T extends Item>(components: readonly T[]): T[] {
  return components.filter((c) => !isCovered(c))
}

/** The items on Already have: any fabric set aside. A partly covered item is on both lists. */
export function alreadyHaveItems<T extends Item>(components: readonly T[]): T[] {
  return components.filter((c) => c.allocations.length > 0)
}

/** "Need 1 ½ yd more" (with "of 2 yd" when some is already set aside), or null when no amount is set. */
export function needText(c: Item): { need: string; of: string | null } | null {
  if (!hasAmount(c)) return null
  const some = isPositive(assignedQty(c))
  return {
    need: `Need ${itemQty(c, stillNeed(c))}${some ? ' more' : ''}`,
    of: some ? `of ${itemQty(c, c.qtyNeeded ?? 0)}` : null,
  }
}

/** One entry of the "Needs:" summary: "2 ¼ yd backing", "1 zipper", or just "binding" with no amount. */
function needsEntry(c: Item): string {
  const name = componentLabel(c).toLowerCase()
  if (!hasAmount(c)) return name
  const amount = itemQty(c, stillNeed(c))
  return c.unit === 'each' ? amount : `${amount} ${name}`
}

/**
 * The summary under the project's facts. Ongoing: "Needs: 2 ¼ yd backing, binding" and "Have: 4 of
 * 6 items". Finished: "Used fabric from 3 items · Took about 4 months".
 */
export function projectSummaryParts(p: Pick<ProjectDetail, 'status' | 'components' | 'progress' | 'dateStarted' | 'dateFinished'>):
  | { finished: false; needs: string; have: string }
  | { finished: true; text: string } {
  if (p.status === 'finished') {
    const used = alreadyHaveItems(p.components).length
    const took = formatDuration(p.dateStarted, p.dateFinished)
    const text = `Used fabric from ${used} ${used === 1 ? 'item' : 'items'}`
    return { finished: true, text: took ? `${text} · ${took}` : text }
  }
  const needs = stillNeededItems(p.components)
  return {
    finished: false,
    needs: needs.length ? needs.map(needsEntry).join(', ') : 'nothing, ready to sew',
    have: `${p.progress.covered} of ${p.progress.total} ${p.progress.total === 1 ? 'item' : 'items'}`,
  }
}

/** How much more is set aside than she has, or 0. */
export function shortBy(f: Pick<Fabric, 'available'>): number {
  return f.available < -QTY_EPSILON ? roundQty(-f.available) : 0
}

/** "Your stash is short by ¼ yd. You have ¾ yd, and 1 yd is set aside across your projects." Null when it isn't short. */
export function shortNote(f: Pick<Fabric, 'kind' | 'precutType' | 'qty' | 'spokenFor' | 'available'>): string | null {
  const short = shortBy(f)
  if (!short) return null
  return `Your stash is short by ${fabricQty(f, short)}. You have ${fabricQty(f, f.qty)}, and ${fabricQty(f, f.spokenFor)} is set aside across your projects.`
}

/** An item's fabric amount in the fabric's own words ("2 packs", "1 ½ yd"), or the item's unit when the fabric is gone. */
export function allocationQty(a: Pick<Allocation, 'qty'>, fabric: Pick<Fabric, 'kind' | 'precutType'> | undefined, item: Item): string {
  return fabric ? fabricQty(fabric, a.qty) : itemQty(item, a.qty)
}

/** The fabric kind an item is counted in: precuts → precut, yards → yardage, each → either. */
export function kindForUnit(unit: QtyUnit): Fabric['kind'] | null {
  if (unit === 'precuts') return 'precut'
  if (unit === 'yards') return 'yardage'
  return null
}

/**
 * The picker's list: her stash matching the search, the item's kind of fabric first (precuts for
 * an item counted in precuts), then the most free first. Prototype `pickerSheet`.
 */
export function pickerFabrics(fabrics: readonly Fabric[], q: string, unit: QtyUnit): Fabric[] {
  const want = kindForUnit(unit)
  const rank = (f: Fabric) => (want && f.kind === want ? 0 : 1)
  return filterFabrics(fabrics, { ...NO_FABRIC_FILTERS, q })
    .map((f, i) => ({ f, i }))
    .sort((a, b) => rank(a.f) - rank(b.f) || b.f.available - a.f.available || a.i - b.i)
    .map(({ f }) => f)
}

/** "6 fat quarters free of 12", "none free of 2 yd" or "short by ½ yd, all 1 yd set aside". */
export function pickerFree(f: Pick<Fabric, 'kind' | 'precutType' | 'qty' | 'available'>): { tone: 'free' | 'none' | 'short'; text: string } {
  const have = fabricQty(f, f.qty)
  if (isPositive(f.available)) return { tone: 'free', text: `${fabricQty(f, f.available)} free of ${have}` }
  const short = shortBy(f)
  if (short) return { tone: 'short', text: `short by ${fabricQty(f, short)}, all ${have} set aside` }
  return { tone: 'none', text: `none free of ${have}` }
}

/**
 * The amount the picker starts with: what the item still needs, but no more than is free when some
 * is free (prototype). Precuts go up to whole packs. Shown as text she can change ("1 ½").
 */
export function defaultPickQty(item: Item, f: Pick<Fabric, 'kind' | 'available'>): string {
  const need = stillNeed(item)
  let n = isPositive(f.available) && isPositive(need) ? Math.min(need, f.available) : need
  if (f.kind === 'precut') n = Math.ceil(n - QTY_EPSILON)
  if (!isPositive(n)) n = 1
  return qtyToText(roundQty(n))
}

/** The problem with the amount typed in the picker or the Change sheet, or null when it's fine. */
export function pickQtyProblem(text: string, f: Pick<Fabric, 'kind'>): string | null {
  const n = parseQty(text)
  if (n === null) return 'Please type an amount, like 2 or 1 1/2.'
  if (!isPositive(n)) return 'Please set aside more than 0.'
  if (f.kind === 'precut' && !isWholeNumber(n)) return 'Precuts are set aside in whole packs, like 1 or 2.'
  return null
}

/**
 * The plain warning when she sets aside more than is free. `already` is what this item has of the
 * fabric before the change (counted in `available` already, so changing an amount isn't counted twice).
 */
export function overFreeWarning(text: string, f: Pick<Fabric, 'available'>, already = 0): string | null {
  const n = parseQty(text)
  if (n === null || !isPositive(n)) return null
  return n > f.available + already + QTY_EPSILON
    ? "That's more than you have free. You can still set it aside, and the project will show that your stash is short."
    : null
}

/** "1 ½ yd of Navy flannel set aside" for the toast. */
export function setAsideToast(f: Pick<Fabric, 'kind' | 'precutType'>, title: string, qty: number): string {
  return `${fabricQty(f, qty)} of ${title} set aside`
}
