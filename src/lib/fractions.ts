// Quantities are plain numbers. Mom types and reads them as fractions ("1 ½", "¾"),
// so every qty field is parsed and shown through these helpers, never parseFloat / toFixed.

export type FabricKind = 'precut' | 'yardage'
export type QtyUnit = 'yards' | 'precuts' | 'each'

/** Largest amount a qty field accepts (matches the Zod schemas). */
export const MAX_QTY = 9999

/** Tolerance for comparing quantities, so sums of eighths don't drift. */
export const QTY_EPSILON = 1e-6

/** Quick buttons on QtyInput: ¼ ½ ¾ 1 yd. */
export const QUICK_YARDS = [0.25, 0.5, 0.75, 1] as const

const UNICODE_FRACTIONS: Record<string, string> = {
  '¼': '1/4',
  '½': '1/2',
  '¾': '3/4',
  '⅛': '1/8',
  '⅜': '3/8',
  '⅝': '5/8',
  '⅞': '7/8',
  '⅓': '1/3',
  '⅔': '2/3',
}

const EIGHTHS = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞']

/** Longer input is refused before any regex runs, so a huge string can't stall the API. */
const MAX_INPUT_LENGTH = 40

const DECIMAL = /^(\d+(\.\d*)?|\.\d+)$/
const WHOLE = /^\d+$/
const FRACTION = /^(\d+)\/(\d+)$/

/** Rounds to 3 decimals, like the numeric(8,3) columns (half away from zero). */
export function roundQty(n: number): number {
  const rounded = Math.round(Number((Math.abs(n) * 1000).toPrecision(12))) / 1000
  return rounded === 0 ? 0 : Math.sign(n) * rounded
}

function fractionValue(part: string): number | null {
  const match = FRACTION.exec(part)
  if (!match) return null
  const denominator = Number(match[2])
  return denominator === 0 ? null : Number(match[1]) / denominator
}

/** Reads one number, one fraction, or a whole number followed by a proper fraction. */
function partsValue(parts: string[]): number | null {
  if (parts.length === 1) {
    const [part] = parts
    return DECIMAL.test(part) ? Number(part) : fractionValue(part)
  }
  if (parts.length === 2 && WHOLE.test(parts[0])) {
    const fraction = fractionValue(parts[1])
    return fraction !== null && fraction < 1 ? Number(parts[0]) + fraction : null
  }
  return null
}

/**
 * "2", "1.5", ".5", "3/4", "1 1/2", "1-1/2", "1½", "1 ½", "2 yds" → a number.
 * Returns null for empty, negative, x/0, over 9999 or anything it can't read.
 */
export function parseQty(input: string): number | null {
  const trimmed = input.trim()
  if (trimmed.length > MAX_INPUT_LENGTH) return null
  const text = trimmed
    .replace(/\s*(yards?|yds?)\.?$/i, '')
    .replace(/[¼½¾⅛⅜⅝⅞⅓⅔]/g, (symbol) => ` ${UNICODE_FRACTIONS[symbol]}`)
    .replace(/(\d)\s*-\s*(?=\d+\/\d)/, '$1 ')
    .trim()
  if (!text) return null

  const value = partsValue(text.split(/\s+/))
  if (value === null || !Number.isFinite(value)) return null
  const rounded = roundQty(value)
  return rounded > MAX_QTY ? null : rounded
}

/** Rounds to the nearest ⅛: 1.5 → "1 ½", 0.75 → "¾", 1.97 → "2", 0 → "0". */
export function formatQty(n: number): string {
  if (!Number.isFinite(n)) return '0'
  const eighths = Math.round(Number((Math.abs(n) * 8).toPrecision(12)))
  if (eighths === 0) return '0'
  const whole = Math.floor(eighths / 8)
  const rest = EIGHTHS[eighths % 8]
  const sign = n < 0 ? '-' : ''
  if (!rest) return `${sign}${whole}`
  return whole ? `${sign}${whole} ${rest}` : `${sign}${rest}`
}

function pluralize(noun: string): string {
  if (/[^s]s$/i.test(noun)) return noun
  if (/(s|x|z|ch|sh)$/i.test(noun)) return `${noun}es`
  if (/[^aeiou]y$/i.test(noun)) return `${noun.slice(0, -1)}ies`
  return `${noun}s`
}

/**
 * An amount with its unit in Mom's words: "1 ½ yd", "1 Charm Pack", "3 Charm Packs",
 * "2 packs", "1 zipper". `itemName` is the precut type for precuts, or the item for "each".
 */
export function formatQtyUnit(n: number, unit: QtyUnit, itemName?: string): string {
  const amount = formatQty(n)
  if (unit === 'yards') return `${amount} yd`
  const name = itemName?.trim() || (unit === 'precuts' ? 'pack' : '')
  if (!name) return amount
  return `${amount} ${amount === '1' ? name : pluralize(name)}`
}

/** The unit a fabric is counted in: precuts by the pack, yardage by the yard. */
export function unitFor(kind: FabricKind): QtyUnit {
  return kind === 'precut' ? 'precuts' : 'yards'
}

export function isWholeNumber(n: number): boolean {
  return Math.abs(n - Math.round(n)) < QTY_EPSILON
}

export function qtyEquals(a: number, b: number): boolean {
  return Math.abs(a - b) < QTY_EPSILON
}

export function isPositive(n: number): boolean {
  return n > QTY_EPSILON
}
