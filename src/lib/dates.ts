// Dates are `YYYY-MM-DD` strings everywhere in app code. "Today" is the browser's local date,
// sent with each request; the server never works it out from its own (UTC) clock.

const DATE_STR = /^(\d{4})-(\d{2})-(\d{2})$/

const pad = (n: number) => String(n).padStart(2, '0')

/** Today's date on this device, as `YYYY-MM-DD`. */
export function localToday(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** True for a real calendar date written `YYYY-MM-DD` ("2026-02-30" is false). */
export function isDateStr(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = DATE_STR.exec(value)
  if (!match) return false
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  if (year < 1900 || year > 2999) return false
  const d = new Date(Date.UTC(year, month - 1, day))
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day
}

/**
 * "Mar 3" this year, "Nov 12, 2025" for other years (or always with `withYear`).
 * Built from the parts, never `new Date('YYYY-MM-DD')`, which is UTC midnight and shows the day
 * before in the US.
 */
export function formatDay(value: string, options: { withYear?: boolean; now?: Date } = {}): string {
  if (!isDateStr(value)) return ''
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day, 12)
  const now = options.now ?? new Date()
  const showYear = options.withYear || year !== now.getFullYear()
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(showYear ? { year: 'numeric' } : {}),
  })
}
