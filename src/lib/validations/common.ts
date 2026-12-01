import { z } from 'zod'
import { isDateStr } from '../dates.js'
import { MAX_QTY, parseQty, roundQty } from '../fractions.js'

/** Trims; empty or missing → null. */
export const optionalText = (max: number, tooLong: string) =>
  z.preprocess(
    (v) => {
      if (v === undefined || v === null) return null
      if (typeof v !== 'string') return v
      const trimmed = v.trim()
      return trimmed === '' ? null : trimmed
    },
    z.string().max(max, tooLong).nullable(),
  )

/**
 * A number, or text like "1 1/2", "¾", "2 yds" read through parseQty; 0 to MAX_QTY, rounded to
 * 3 places. `message` is shown when it can't be read.
 */
export const qtyAmount = (message: string) =>
  z
    .union([z.number(), z.string()], { error: message })
    .transform((v, ctx) => {
      const n = typeof v === 'number' ? v : parseQty(v)
      if (n === null || !Number.isFinite(n)) {
        ctx.addIssue({ code: 'custom', message })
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

/** A `YYYY-MM-DD` date. */
export const dateField = z.string({ error: 'Please pick a real date.' }).refine(isDateStr, 'Please pick a real date.')
