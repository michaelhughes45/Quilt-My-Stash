import { z } from 'zod'
import { isPositive } from '../fractions.js'
import { LIMITS } from '../limits.js'
import { COMPONENT_KEYS, PROJECT_TYPE_KEYS, PROJECT_TYPES, templateProblems } from '../projectTypes.js'
import { dateField, optionalText, qtyAmount } from './common.js'

const requiredText = (max: number, missing: string, tooLong: string) =>
  z.string({ error: missing }).trim().min(1, missing).max(max, tooLong)

const amount = qtyAmount('Please type an amount, like 2 or 1 1/2.')

/** How much an item needs. Blank or missing → null ("amount not set"). */
const neededField = z.preprocess(
  (v) => (v === undefined || v === null || (typeof v === 'string' && v.trim() === '') ? null : v),
  amount.nullable(),
)

/** How much fabric to set aside: more than 0. */
const setAsideField = amount.refine(isPositive, 'Please set aside more than 0.')

/** A hand-typed date: blank or missing → null (keep the automatic date). */
const optionalDate = z.preprocess((v) => (v === undefined || v === '' ? null : v), dateField.nullable())

const unitField = z.enum(['yards', 'precuts', 'each'], { error: 'Please choose yards, precuts or each.' })
const componentField = z.enum(COMPONENT_KEYS, { error: 'Please choose an item from the list.' })
const typeField = z.enum(PROJECT_TYPE_KEYS, { error: 'Please choose the kind of project.' })
const labelField = optionalText(60, 'Please keep the name to 60 letters or fewer.')

/** An item on the New project form (and "+ Add item"). The label only counts for "other". */
export const componentInputSchema = z
  .object({ component: componentField, label: labelField, unit: unitField, qtyNeeded: neededField })
  .transform((c) => ({ ...c, label: c.component === 'other' ? c.label : null }))

/** Changing an item: its amount, unit, and an "other" item's name. Which item it is can't change. */
export const componentUpdateSchema = z.object({ label: labelField, unit: unitField, qtyNeeded: neededField })

const infoFields = {
  name: requiredText(120, 'Give the project a name.', 'Please keep the name to 120 letters or fewer.'),
  type: typeField,
  finishedSize: requiredText(60, 'Enter the finished size, like 60" x 72".', 'Please use a shorter size.'),
  blockSize: optionalText(60, 'Please use a shorter block size.'),
}

/** Types without a block size never store one. */
const dropBlockSize = <T extends { type: keyof typeof PROJECT_TYPES; blockSize: string | null }>(v: T): T => ({
  ...v,
  blockSize: PROJECT_TYPES[v.type].blockSize ? v.blockSize : null,
})

/** POST /api/projects: a new (planned) project with its items, checked against its type's template. */
export const projectCreateSchema = z
  .object({
    ...infoFields,
    components: z
      .array(componentInputSchema)
      .max(LIMITS.componentsPerProject, `A project can have up to ${LIMITS.componentsPerProject} items.`)
      .default([]),
  })
  .superRefine((v, ctx) => {
    for (const message of templateProblems(v.type, v.components)) {
      ctx.addIssue({ code: 'custom', path: ['components'], message })
    }
  })
  .transform(dropBlockSize)

/**
 * PUT /api/projects?id=: info, status and hand-typed dates. `today` is the browser's date, used
 * for the automatic dates. Finishing goes through Finish project (spec 17), not this.
 */
export const projectUpdateSchema = z
  .object({
    ...infoFields,
    status: z.enum(['planned', 'in_progress', 'finished'], { error: 'Please choose a status.' }),
    dateStarted: optionalDate,
    dateFinished: optionalDate,
    today: dateField,
  })
  .transform(dropBlockSize)

/** POST /api/projects?id=&action=finish: `today` is the browser's date (the finish date). */
export const projectFinishSchema = z.object({ today: dateField })

/** POST /api/allocations (the ids are read separately, so a bad one is a 404). */
export const allocationCreateSchema = z.object({ qty: setAsideField })

/** PUT /api/allocations?id=: a new amount. */
export const allocationUpdateSchema = z.object({ qty: setAsideField })

export type ComponentInput = z.infer<typeof componentInputSchema>
export type ComponentUpdate = z.infer<typeof componentUpdateSchema>
export type ProjectCreateInput = z.infer<typeof projectCreateSchema>
export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>
