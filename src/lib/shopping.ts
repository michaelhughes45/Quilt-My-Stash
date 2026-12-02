// The shopping list (prototype `pageShopping`, `shopAdd`): what her planned and in-progress
// projects still need, worked out from the saved projects and stash, so it needs no request of its own.

import type { Fabric } from '../types/fabrics'
import type { Project, ProjectComponent } from '../types/projects'
import type { FabricDraft } from './fabricDraft'
import { qtyToText } from './fabricDraft'
import { fabricLabel, fabricQty } from './fabricText'
import { isPositive, QTY_EPSILON, roundQty } from './fractions'
import { itemQty, shortBy } from './projectPage'
import { componentLabel, PROJECT_TYPES } from './projectTypes'
import { hasAmount, isCovered, SHOWS_AS_ZERO, stillNeed } from './stash'
import { projectSwatches, type Swatch } from './swatches'

/** One thing to pick up: "Backing" and "1 ½ yd", or "Binding" with no amount set. */
export interface ShoppingItem {
  componentId: string
  label: string
  /** The amount still needed in the item's own unit, or null when she hasn't set one. */
  amount: string | null
  /** "For a 60" x 72" quilt. Wide backing saves piecing.", or null. */
  hint: string | null
}

export interface ShoppingGroup {
  project: Pick<Project, 'id' | 'name' | 'type' | 'status'>
  /** The fabric already set aside, background first, up to 6: what to match in the shop. */
  goesWith: Swatch[]
  items: ShoppingItem[]
}

/** A fabric with more set aside for projects than she has. */
export interface ShortFabric {
  fabricId: string
  label: string
  /** "¼ yd more". */
  more: string
  /** "Set aside for Table Runner and Christmas Pillow". */
  setAsideFor: string
}

export interface ShoppingList {
  groups: ShoppingGroup[]
  short: ShortFabric[]
  /** Every line on the page: items plus short fabrics. */
  count: number
}

const MAX_GOES_WITH = 6

/** One width of quilting cotton is about 42"; anything wider needs a pieced or wide backing. */
const COTTON_WIDTH = 42

/** "A", "B and C". */
export function listWords(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** "a" or "an" before a size that starts with a number: an 8", an 11", an 18", an 80". */
function article(size: string): 'a' | 'an' {
  return /^(8|11(?!\d)|18(?!\d))/.test(size) ? 'an' : 'a'
}

/** The first number in a size ("60" x 72"" → 60), or null. Prototype `parseFloat(finishedSize)`. */
export function sizeWidth(size: string): number | null {
  const m = /\d+(?:\.\d+)?/.exec(size)
  return m ? Number(m[0]) : null
}

/** The type in a sentence: "quilt", "table runner"; "project" for Other. */
function typeWords(type: Project['type']): string {
  return type === 'other' ? 'project' : PROJECT_TYPES[type].label.toLowerCase()
}

/**
 * The size hint under an item, so she buys the right piece: backing "For a 60" x 72" quilt."
 * (plus "Wide backing saves piecing." when wider than 42"), binding "To bind a …", batting "To fit …".
 */
export function sizeHint(component: Pick<ProjectComponent, 'component'>, project: Pick<Project, 'type' | 'finishedSize'>): string | null {
  const size = project.finishedSize.trim()
  if (!size) return null
  const thing = `${article(size)} ${size} ${typeWords(project.type)}`
  switch (component.component) {
    case 'backing': {
      const width = sizeWidth(size)
      return `For ${thing}.${width !== null && width > COTTON_WIDTH ? ' Wide backing saves piecing.' : ''}`
    }
    case 'binding':
      return `To bind ${thing}.`
    case 'batting':
      return `To fit ${size}.`
    default:
      return null
  }
}

function shoppingItem(c: ProjectComponent, project: Project): ShoppingItem {
  return {
    componentId: c.id,
    label: componentLabel(c),
    amount: hasAmount(c) ? itemQty(c, stillNeed(c)) : null,
    hint: sizeHint(c, project),
  }
}

function goesWith(project: Project): Swatch[] {
  const { swatches, background } = projectSwatches(project.components)
  return (background ? [background, ...swatches] : swatches).slice(0, MAX_GOES_WITH)
}

/** Fabric spoken for by more than she has, by more than shows as 0. */
export function shortFabrics(fabrics: readonly Fabric[]): ShortFabric[] {
  return fabrics
    .filter((f) => shortBy(f) >= SHOWS_AS_ZERO)
    .map((f) => ({
      fabricId: f.id,
      label: fabricLabel(f),
      more: `${fabricQty(f, shortBy(f))} more`,
      setAsideFor: f.projectNames.length ? `Set aside for ${listWords(f.projectNames)}` : 'Set aside for your projects',
    }))
}

/**
 * Everything to pick up (prototype `pageShopping`): for each planned or in-progress project, the
 * items not yet covered, including those with no amount set, with only what's still missing. Then
 * the fabrics she's short of: the items they're set aside for count as covered, so they'd be missed.
 * No totals across projects (two backings are usually two different fabrics).
 */
export function shoppingList(projects: readonly Project[], fabrics: readonly Fabric[]): ShoppingList {
  const groups = projects
    .filter((p) => p.status !== 'finished')
    .map((p) => ({
      project: { id: p.id, name: p.name, type: p.type, status: p.status },
      goesWith: goesWith(p),
      items: [...p.components]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .filter((c) => !isCovered(c))
        .map((c) => shoppingItem(c, p)),
    }))
    .filter((g) => g.items.length > 0)
  const short = shortFabrics(fabrics)
  return { groups, short, count: groups.reduce((n, g) => n + g.items.length, 0) + short.length }
}

/** "6 things to pick up for your planned and in-progress projects." */
export function shoppingSubtitle(count: number): string {
  return count
    ? `${count} ${count === 1 ? 'thing' : 'things'} to pick up for your planned and in-progress projects.`
    : 'Everything your planned and in-progress projects still need.'
}

/** The item a fabric bought from the shopping list is for: carried to `/stash/new` in router state. */
export interface ShoppingTarget {
  projectId: string
  componentId: string
}

export interface ShoppingReturnState {
  shoppingFor: ShoppingTarget
}

/** Router state for "Add it to my stash". */
export function shoppingReturnState(target: ShoppingTarget): ShoppingReturnState {
  return { shoppingFor: target }
}

const ID = /^[0-9a-f-]{36}$/i

/** The item in router state, read defensively (anything odd counts as none). */
export function shoppingTarget(state: unknown): ShoppingTarget | null {
  if (typeof state !== 'object' || state === null || !('shoppingFor' in state)) return null
  const t = (state as { shoppingFor: unknown }).shoppingFor
  if (typeof t !== 'object' || t === null) return null
  const { projectId, componentId } = t as Record<string, unknown>
  if (typeof projectId !== 'string' || typeof componentId !== 'string' || !ID.test(projectId) || !ID.test(componentId)) return null
  return { projectId, componentId }
}

/** The project and item the target points at, if it's still an unfinished project's item. */
export function findTarget(
  projects: readonly Project[] | undefined,
  target: ShoppingTarget | null,
): { project: Project; component: ProjectComponent } | null {
  if (!target || !projects) return null
  const project = projects.find((p) => p.id === target.projectId)
  const component = project?.components.find((c) => c.id === target.componentId)
  return project && component && project.status !== 'finished' ? { project, component } : null
}

/** "backing in Sunrise Lap Quilt". */
export function targetWords(project: Pick<Project, 'name'>, component: Pick<ProjectComponent, 'component' | 'label'>): string {
  return `${componentLabel(component).toLowerCase()} in ${project.name}`
}

/**
 * The fabric form filled in for an item from the shopping list (prototype `shopAdd`): a precut for
 * an item counted in precuts (whole packs, at least 1), otherwise yardage described as "Backing for
 * Sunrise Lap Quilt" with the missing amount; batting gets the fabric type "Batting".
 */
export function shoppingDraft(base: FabricDraft, project: Pick<Project, 'name'>, component: ProjectComponent): FabricDraft {
  const need = stillNeed(component)
  if (component.unit === 'precuts') {
    return { ...base, kind: 'precut', qtyText: String(Math.max(1, Math.ceil(need - QTY_EPSILON))) }
  }
  return {
    ...base,
    kind: 'yardage',
    name: `${componentLabel(component)} for ${project.name}`,
    fabricType: component.component === 'batting' ? 'Batting' : '',
    qtyText: isPositive(need) ? qtyToText(need) : '',
  }
}

/**
 * How much of the new fabric to set aside for the item: what it still needs, but no more than she
 * bought; all of it when no amount is set; nothing when the item got its fabric meanwhile (another
 * tab or phone). A precut is set aside in whole packs.
 */
export function shoppingSetAsideQty(fabric: Pick<Fabric, 'kind' | 'qty'>, component: ProjectComponent): number {
  const need = stillNeed(component)
  if (hasAmount(component) && !isPositive(need)) return 0
  let n = isPositive(need) ? Math.min(fabric.qty, need) : fabric.qty
  if (fabric.kind === 'precut') n = Math.min(fabric.qty, Math.ceil(n - QTY_EPSILON))
  return roundQty(n)
}
