import { z } from 'zod'
import { isDateStr } from '../dates.js'
import { isWholeNumber, MAX_QTY, parseQty, roundQty } from '../fractions.js'

const CATEGORY_NAME_MAX = 40
export const CATEGORIES_PER_FABRIC = 20

/** Trims; empty or missing → null. */
const optionalText = (max: number, tooLong: string) =>
  z.preprocess(
    (v) => {
      if (v === undefined || v === null) return null
      if (typeof v !== 'string') return v
      const trimmed = v.trim()
      return trimmed === '' ? null : trimmed
    },
    z.string().max(max, tooLong).nullable(),
  )

/** A number, or text like "1 1/2", "¾", "2 yds" read through parseQty. */
export const qtyField = z
  .union([z.number(), z.string()], { error: 'Please type how much you have, like 2 or 1 1/2.' })
  .transform((v, ctx) => {
    const n = typeof v === 'number' ? v : parseQty(v)
    if (n === null || !Number.isFinite(n)) {
      ctx.addIssue({ code: 'custom', message: 'Please type how much you have, like 2 or 1 1/2.' })
      return z.NEVER
    }
    return n
  })
  .pipe(
    z
      .number()
      .min(0, 'The amount can’t be less than 0.')
      .max(MAX_QTY, `Please use an amount of ${MAX_QTY.toLocaleString('en-US')} or less.`)
      .transform(roundQty),
  )

const dateField = z.string().refine(isDateStr, 'Please pick a real date.')

export const categoryNameField = z
  .string({ error: 'Please type a category name.' })
  .trim()
  .min(1, 'Please type a category name.')
  .max(CATEGORY_NAME_MAX, `Please keep category names to ${CATEGORY_NAME_MAX} letters or fewer.`)

/** Same name in any capitals counts once; the first spelling wins. */
function uniqueNames(names: string[]): string[] {
  const seen = new Set<string>()
  return names.filter((name) => {
    const key = name.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * A fabric from the form (POST and PUT /api/fabrics). Unknown keys (including any `user_id`)
 * are dropped. `dateAdded` may be left out: POST then uses `today`, PUT keeps the saved date.
 */
export const fabricSchema = z
  .object({
    kind: z.enum(['precut', 'yardage'], { error: 'Please choose precut or yardage.' }),
    precutType: optionalText(60, 'Please use a shorter precut type.'),
    name: optionalText(120, 'Please use a shorter description.'),
    fabricType: optionalText(80, 'Please use a shorter fabric type.'),
    collection: optionalText(80, 'Please use a shorter collection name.'),
    maker: optionalText(80, 'Please use a shorter maker name.'),
    notes: optionalText(2000, 'Please keep notes to 2,000 letters or fewer.'),
    qty: qtyField,
    dateAdded: dateField.optional(),
    /** The browser's local date (`localToday()`), used when `dateAdded` is left out. */
    today: dateField.optional(),
    categoryNames: z
      .array(categoryNameField)
      .max(CATEGORIES_PER_FABRIC, `Please use ${CATEGORIES_PER_FABRIC} categories or fewer.`)
      .default([])
      .transform(uniqueNames),
  })
  .superRefine(
    (v, ctx) => {
      // Runs even when other fields failed, so the form shows every problem at once. A field that
      // failed may still hold its raw input here, hence the type checks.
      if (v.kind === 'precut' && v.precutType == null) {
        ctx.addIssue({ code: 'custom', path: ['precutType'], message: 'Please choose the kind of precut.' })
      }
      if (v.kind === 'precut' && typeof v.qty === 'number' && !isWholeNumber(v.qty)) {
        ctx.addIssue({ code: 'custom', path: ['qty'], message: 'Precuts are counted in whole packs, like 1 or 3.' })
      }
      if (v.kind === 'yardage' && v.name == null) {
        ctx.addIssue({ code: 'custom', path: ['name'], message: 'Please describe the fabric, like “Navy flannel”.' })
      }
    },
    { when: (payload) => typeof payload.value === 'object' && payload.value !== null },
  )
  .transform((v) => ({
    ...v,
    precutType: v.kind === 'precut' ? v.precutType : null,
    qty: v.kind === 'precut' ? Math.round(v.qty) : v.qty,
  }))

export const categorySchema = z.object({ name: categoryNameField })

export type FabricInput = z.infer<typeof fabricSchema>
export type CategoryInput = z.infer<typeof categorySchema>
