// The New project form's working copy (prototype `newProjectForm` / `npTemplate`). Amounts stay
// as the text she typed ("1 1/2") until save; `projectCreateSchema` reads them with parseQty.

import type { QtyUnit } from '../types/fabrics'
import type { FormErrors } from './formErrors'
import { LIMITS } from './limits'
import { componentRule, COMPONENTS, PROJECT_TYPES, templateFor, type ComponentKey, type ProjectType } from './projectTypes'

/** One template item: ticked or not, how much, and in what. */
export interface ItemDraft {
  on: boolean
  qtyText: string
  unit: QtyUnit
}

/** An "other" row she added ("Handles"). `key` only tells the rows apart on screen. */
export interface OtherDraft {
  key: number
  label: string
  qtyText: string
  unit: QtyUnit
}

export interface ProjectDraft {
  name: string
  type: ProjectType
  finishedSize: string
  blockSize: string
  /**
   * Every item she has seen, by key. Items the current type doesn't have are kept (not shown or
   * sent), so switching to a bag and back to a quilt doesn't lose the border she typed.
   */
  items: Partial<Record<ComponentKey, ItemDraft>>
  /** Also kept while the type has no "other" items; only sent when it does. */
  others: OtherDraft[]
}

export const DEFAULT_PROJECT_TYPE: ProjectType = 'quilt'

/** The items the type lists on the form, in order ("other" rows are separate). */
export function checklistItems(type: ProjectType) {
  return templateFor(type).filter((item) => item.component !== 'other')
}

export function allowsOthers(type: ProjectType): boolean {
  return componentRule(type, 'other') !== null
}

export function hasBlockSize(type: ProjectType): boolean {
  return PROJECT_TYPES[type].blockSize
}

function itemsFor(type: ProjectType, kept: ProjectDraft['items']): ProjectDraft['items'] {
  const items = { ...kept }
  for (const { component, unit, required } of checklistItems(type)) {
    const old = items[component]
    // Required items are always ticked; one she already had keeps its amount and unit.
    items[component] = old ? { ...old, on: old.on || required } : { on: required, qtyText: '', unit }
  }
  return items
}

/** A blank quilt: required items ticked, optional ones not, no amounts (prototype `newProjectForm`). */
export function newProjectDraft(type: ProjectType = DEFAULT_PROJECT_TYPE): ProjectDraft {
  return { name: '', type, finishedSize: '', blockSize: '', items: itemsFor(type, {}), others: [] }
}

/** Another type: the items both types have keep what she typed; the new type's required ones are ticked. */
export function changeType(d: ProjectDraft, type: ProjectType): ProjectDraft {
  if (d.type === type) return d
  return { ...d, type, items: itemsFor(type, d.items) }
}

export function updateItem(d: ProjectDraft, component: ComponentKey, patch: Partial<ItemDraft>): ProjectDraft {
  const item = d.items[component]
  if (!item) return d
  // A required item can't be unticked.
  const on = componentRule(d.type, component) === 'required' ? true : (patch.on ?? item.on)
  return { ...d, items: { ...d.items, [component]: { ...item, ...patch, on } } }
}

/** How many items the project would have: ticked ones plus the "other" rows. */
export function itemCount(d: ProjectDraft): number {
  const ticked = checklistItems(d.type).filter(({ component }) => d.items[component]?.on).length
  return ticked + (allowsOthers(d.type) ? d.others.length : 0)
}

/** "+ Add another item" works until the project would reach the item limit. */
export function canAddOther(d: ProjectDraft): boolean {
  return allowsOthers(d.type) && itemCount(d) < LIMITS.componentsPerProject
}

/** A new blank "other" row, counted in each (prototype `npOtherAdd`). Returns the draft and the row's key. */
export function addOther(d: ProjectDraft): { draft: ProjectDraft; key: number } {
  const key = d.others.reduce((max, o) => Math.max(max, o.key), 0) + 1
  const row: OtherDraft = { key, label: '', qtyText: '', unit: COMPONENTS.other.unit }
  return { draft: { ...d, others: [...d.others, row] }, key }
}

export function updateOther(d: ProjectDraft, key: number, patch: Partial<Omit<OtherDraft, 'key'>>): ProjectDraft {
  return { ...d, others: d.others.map((o) => (o.key === key ? { ...o, ...patch } : o)) }
}

export function removeOther(d: ProjectDraft, key: number): ProjectDraft {
  return { ...d, others: d.others.filter((o) => o.key !== key) }
}

/** Field names on the form, so an error lands under the right row. */
export const itemField = (component: ComponentKey) => `item-${component}`
export const otherField = (key: number, part: 'label' | 'qty') => `other-${key}-${part}`

/** An "other" row with nothing typed in it is left out (prototype `createProject`). */
const isBlankOther = (o: OtherDraft) => o.label.trim() === '' && o.qtyText.trim() === ''

/**
 * What the form sends through `projectCreateSchema`, plus the form field behind each item, in the
 * same order, so the schema's `components.2.qtyNeeded` can be shown under its row.
 */
export function draftToInput(d: ProjectDraft) {
  const components: { component: ComponentKey; label: string | null; unit: QtyUnit; qtyNeeded: string }[] = []
  const rows: { qty: string; label?: string }[] = []
  for (const { component } of checklistItems(d.type)) {
    const item = d.items[component]
    if (!item?.on) continue
    components.push({ component, label: null, unit: item.unit, qtyNeeded: item.qtyText })
    rows.push({ qty: itemField(component) })
  }
  if (allowsOthers(d.type)) {
    for (const o of d.others) {
      if (isBlankOther(o)) continue
      components.push({ component: 'other', label: o.label, unit: o.unit, qtyNeeded: o.qtyText })
      rows.push({ qty: otherField(o.key, 'qty'), label: otherField(o.key, 'label') })
    }
  }
  const input = {
    name: d.name,
    type: d.type,
    finishedSize: d.finishedSize,
    blockSize: hasBlockSize(d.type) ? d.blockSize : null,
    components,
  }
  return { input, rows }
}

interface Issue {
  path: readonly PropertyKey[]
  message: string
}

/**
 * Schema issues → one message per form field. An item's amount or name goes under its own row;
 * anything else about the list (a missing required item, too many items) goes under `components`.
 */
export function projectFormErrors(issues: readonly Issue[], rows: ReturnType<typeof draftToInput>['rows']): FormErrors {
  const errors: FormErrors = {}
  for (const { path, message } of issues) {
    const [top, index, part] = path
    let field: string | undefined
    if (top === 'components' && typeof index === 'number') {
      const row = rows[index]
      field = part === 'label' ? row?.label : part === 'qtyNeeded' ? row?.qty : undefined
      field ??= 'components'
    } else if (typeof top === 'string') field = top
    if (field && !(field in errors)) errors[field] = message
  }
  return errors
}

/** Only what the form shows, so items kept from another type don't count as a change. */
function shown(d: ProjectDraft) {
  return {
    ...draftToInput(d).input,
    items: checklistItems(d.type).map(({ component }) => d.items[component]),
    others: allowsOthers(d.type) ? d.others.map(({ label, qtyText, unit }) => ({ label, qtyText, unit })) : [],
  }
}

/** Has she typed or changed anything? Then leaving the page asks first. */
export function isDraftChanged(d: ProjectDraft): boolean {
  return JSON.stringify(shown(d)) !== JSON.stringify(shown(newProjectDraft()))
}

/** How many saved items have no amount yet, for the toast after creating. */
export function blankAmounts(d: ProjectDraft): number {
  return draftToInput(d).input.components.filter((c) => c.qtyNeeded.trim() === '').length
}
