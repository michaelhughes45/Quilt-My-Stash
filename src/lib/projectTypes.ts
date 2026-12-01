import type { QtyUnit } from '../types/fabrics.js'

/**
 * The fabric items a project can have, with the unit each starts with (she can change it).
 * Prototype `COMP`.
 */
export const COMPONENTS = {
  precut_yardage: { label: 'Precut / yardage', unit: 'precuts' },
  background: { label: 'Background', unit: 'yards' },
  backing: { label: 'Backing', unit: 'yards' },
  border: { label: 'Border', unit: 'yards' },
  binding: { label: 'Binding', unit: 'yards' },
  interfacing: { label: 'Interfacing', unit: 'yards' },
  batting: { label: 'Batting', unit: 'yards' },
  zipper: { label: 'Zipper', unit: 'each' },
  other: { label: 'Other', unit: 'each' },
} as const satisfies Record<string, { label: string; unit: QtyUnit }>

export type ComponentKey = keyof typeof COMPONENTS

/** Every item key, in the order the forms list them. */
export const COMPONENT_KEYS = Object.keys(COMPONENTS) as ComponentKey[]

/** An item the type has: required ones are ticked and locked on the New project form. Left out = not allowed. */
export type ComponentRule = 'required' | 'optional'

export interface ProjectTemplate {
  label: string
  /** Whether the type has a block size. */
  blockSize: boolean
  components: Partial<Record<ComponentKey, ComponentRule>>
}

const QUILTISH: ProjectTemplate['components'] = {
  precut_yardage: 'required',
  background: 'optional',
  backing: 'required',
  border: 'optional',
  binding: 'optional',
  interfacing: 'optional',
  batting: 'required',
}

/**
 * Project types (PLAN.md "Project type templates", prototype `TYPES`). A new type is one more
 * line here.
 */
export const PROJECT_TYPES = {
  quilt: { label: 'Quilt', blockSize: true, components: QUILTISH },
  runner: { label: 'Table runner', blockSize: true, components: QUILTISH },
  pillow: { label: 'Pillow', blockSize: true, components: QUILTISH },
  bag: {
    label: 'Bag',
    blockSize: false,
    components: {
      precut_yardage: 'required',
      background: 'optional',
      backing: 'required',
      binding: 'optional',
      interfacing: 'optional',
      batting: 'required',
      zipper: 'optional',
      other: 'optional',
    },
  },
  other: {
    label: 'Other',
    blockSize: true,
    components: Object.fromEntries(COMPONENT_KEYS.map((k) => [k, 'optional'])),
  },
} as const satisfies Record<string, ProjectTemplate>

export type ProjectType = keyof typeof PROJECT_TYPES

export const PROJECT_TYPE_KEYS = Object.keys(PROJECT_TYPES) as ProjectType[]

export interface TemplateItem {
  component: ComponentKey
  label: string
  unit: QtyUnit
  required: boolean
  /** Only "other" can be added more than once. */
  repeatable: boolean
}

/** The items a type allows, in form order. */
export function templateFor(type: ProjectType): TemplateItem[] {
  const rules: ProjectTemplate['components'] = PROJECT_TYPES[type].components
  return COMPONENT_KEYS.flatMap((component) => {
    const rule = rules[component]
    if (!rule) return []
    const { label, unit } = COMPONENTS[component]
    return [{ component, label, unit, required: rule === 'required', repeatable: isRepeatable(component) }]
  })
}

/** 'required', 'optional', or null when the type doesn't have that item. */
export function componentRule(type: ProjectType, component: ComponentKey): ComponentRule | null {
  const rules: ProjectTemplate['components'] = PROJECT_TYPES[type].components
  return rules[component] ?? null
}

export function isRepeatable(component: ComponentKey): boolean {
  return component === 'other'
}

export function isProjectType(value: unknown): value is ProjectType {
  return typeof value === 'string' && Object.hasOwn(PROJECT_TYPES, value)
}

/** "Backing", or an "other" item's own name ("Handles"). Prototype `compLabel`. */
export function componentLabel(c: { component: ComponentKey; label: string | null }): string {
  return c.component === 'other' && c.label ? c.label : COMPONENTS[c.component].label
}

/**
 * Why a new project's items don't fit its type, as plain sentences (empty when they do):
 * a required item missing, an item the type doesn't have, or the same item twice.
 */
export function templateProblems(type: ProjectType, components: readonly { component: ComponentKey }[]): string[] {
  const { label: typeLabel } = PROJECT_TYPES[type]
  const problems: string[] = []
  const seen = new Set<ComponentKey>()
  for (const { component } of components) {
    const name = COMPONENTS[component].label.toLowerCase()
    if (!componentRule(type, component)) problems.push(`A ${typeLabel.toLowerCase()} doesn’t have ${name}.`)
    else if (seen.has(component) && !isRepeatable(component)) problems.push(`${COMPONENTS[component].label} is listed twice.`)
    seen.add(component)
  }
  for (const item of templateFor(type)) {
    if (item.required && !seen.has(item.component)) problems.push(`A ${typeLabel.toLowerCase()} needs ${item.label.toLowerCase()}.`)
  }
  return problems
}
