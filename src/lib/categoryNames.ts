import { CATEGORIES_PER_FABRIC, categoryNameField } from './validations/fabrics'

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/**
 * Adds a typed category to a fabric's list. An existing category in any capitals keeps its saved
 * spelling; one she already chose is left as is. New names are created when the fabric is saved.
 */
export function addCategoryName(
  chosen: string[],
  typed: string,
  existing: string[],
): { names: string[]; error?: undefined } | { error: string } {
  const result = categoryNameField.safeParse(typed)
  if (!result.success) return { error: result.error.issues[0]?.message ?? 'Please type a category name.' }
  const name = existing.find((e) => same(e, result.data)) ?? result.data
  if (chosen.some((c) => same(c, name))) return { names: chosen }
  if (chosen.length >= CATEGORIES_PER_FABRIC) {
    return { error: `Please use ${CATEGORIES_PER_FABRIC} categories or fewer.` }
  }
  return { names: [...chosen, name] }
}

/** Her categories that this fabric doesn't have yet, in their saved order. */
export function unusedCategories(existing: string[], chosen: string[]): string[] {
  return existing.filter((e) => !chosen.some((c) => same(c, e)))
}
