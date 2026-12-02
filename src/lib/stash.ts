import { isPositive, roundQty } from './fractions.js'
import { componentLabel, type ComponentKey } from './projectTypes.js'

/** The parts of an item the stash math needs. */
export interface ComponentAmounts {
  qtyNeeded: number | null
  allocations: readonly { qty: number }[]
}

/** How much stash fabric is set aside for the item. Prototype `assigned`. */
export function assignedQty(c: ComponentAmounts): number {
  return roundQty(c.allocations.reduce((total, a) => total + a.qty, 0))
}

/** Whether she has filled in how much the item needs (a blank or 0 amount isn't one). */
export function hasAmount(c: ComponentAmounts): boolean {
  return c.qtyNeeded !== null && isPositive(c.qtyNeeded)
}

/** Less than half an eighth: it shows as "0" (formatQty rounds to ⅛), so it counts as nothing left. */
export const SHOWS_AS_ZERO = 1 / 16

/**
 * How much more the item needs: max(0, needed − assigned), 0 when no amount is set. Prototype
 * `missing`. A remainder too small to show (three ⅓ stored as 0.333 each leave 0.001) is 0.
 * Use `hasAmount` to tell "nothing left" from "amount not set".
 */
export function stillNeed(c: ComponentAmounts): number {
  if (!hasAmount(c)) return 0
  const left = roundQty((c.qtyNeeded ?? 0) - assignedQty(c))
  return left < SHOWS_AS_ZERO ? 0 : left
}

/** An item with an amount, all of it set aside from the stash. One with no amount is never covered. */
export function isCovered(c: ComponentAmounts): boolean {
  return hasAmount(c) && stillNeed(c) === 0
}

/** Covered items out of all items. */
export function projectProgress(components: readonly ComponentAmounts[]): { covered: number; total: number } {
  return { covered: components.filter(isCovered).length, total: components.length }
}

/** "4 of 6 items have fabric". */
export function progressText({ covered, total }: { covered: number; total: number }): string {
  return `${covered} of ${total} ${total === 1 ? 'item has' : 'items have'} fabric`
}

/** The names of the items not yet covered, in item order ("Backing", "Binding"). */
export function stillNeedLabels(
  components: readonly (ComponentAmounts & { component: ComponentKey; label: string | null })[],
): string[] {
  return components.filter((c) => !isCovered(c)).map(componentLabel)
}
