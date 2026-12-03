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

/** Whole days from one `YYYY-MM-DD` to another, counted on the calendar (no daylight-saving drift). */
export function daysBetween(from: string, to: string): number | null {
  if (!isDateStr(from) || !isDateStr(to)) return null
  const utc = (s: string) => {
    const [y, m, d] = s.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((utc(to) - utc(from)) / 86_400_000)
}

/**
 * How long a project took, in the prototype's words (`took`): "Took 5 days", "Took 3 weeks",
 * "Took about 2 months". Empty when a date is missing or the finish is before the start.
 */
export function formatDuration(started: string | null, finished: string | null): string {
  const days = started && finished ? daysBetween(started, finished) : null
  if (days === null || days < 0) return ''
  if (days < 2) return 'Took 1 day'
  if (days < 14) return `Took ${days} days`
  if (days < 70) return `Took ${Math.round(days / 7)} weeks`
  return `Took about ${Math.round(days / 30)} months`
}

/**
 * When a saved copy is from, for the offline note: "10:42 AM" today, "yesterday at 10:42 AM", else
 * "Nov 30 at 10:42 AM" (with the year when it isn't this year). Times are this device's local time.
 */
export function formatSavedAt(savedAtMs: number, now: Date = new Date()): string {
  const saved = new Date(savedAtMs)
  const time = saved.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const day = localToday(saved)
  const today = localToday(now)
  if (day === today) return time
  if (daysBetween(day, today) === 1) return `yesterday at ${time}`
  return `${formatDay(day, { now })} at ${time}`
}
