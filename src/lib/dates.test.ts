import { afterEach, describe, expect, it, vi } from 'vitest'
import { daysBetween, formatDay, formatDuration, formatSavedAt, isDateStr, localToday } from './dates'

afterEach(() => {
  vi.useRealTimers()
})

describe('localToday', () => {
  it('uses the local date, not UTC', () => {
    vi.useFakeTimers()
    // 11:30 pm on Mar 3 local time
    vi.setSystemTime(new Date(2026, 2, 3, 23, 30))
    expect(localToday()).toBe('2026-03-03')
  })

  it('pads month and day', () => {
    expect(localToday(new Date(2026, 0, 5, 9))).toBe('2026-01-05')
  })
})

describe('isDateStr', () => {
  it.each(['2026-11-30', '2024-02-29', '1999-12-31'])('accepts %s', (value) => {
    expect(isDateStr(value)).toBe(true)
  })

  it.each([
    '2026-02-30',
    '2025-02-29',
    '2026-13-01',
    '2026-00-10',
    '2026-1-5',
    '26-11-30',
    '2026-11-30T00:00:00Z',
    ' 2026-11-30',
    '',
    '1800-01-01',
    null,
    20261130,
  ])('refuses %j', (value) => {
    expect(isDateStr(value)).toBe(false)
  })
})

describe('formatDay', () => {
  const now = new Date(2026, 10, 30, 12)

  it('leaves the year off for this year', () => {
    expect(formatDay('2026-03-03', { now })).toBe('Mar 3')
  })

  it('adds the year for other years', () => {
    expect(formatDay('2025-11-12', { now })).toBe('Nov 12, 2025')
  })

  it('adds the year when asked', () => {
    expect(formatDay('2026-03-03', { now, withYear: true })).toBe('Mar 3, 2026')
  })

  it('shows the same day in any timezone (no UTC shift)', () => {
    expect(formatDay('2026-01-01', { now })).toBe('Jan 1')
  })

  it('returns an empty string for a bad date', () => {
    expect(formatDay('nope', { now })).toBe('')
  })
})

describe('daysBetween', () => {
  it('counts calendar days, across a daylight-saving change', () => {
    expect(daysBetween('2026-03-01', '2026-03-15')).toBe(14)
    expect(daysBetween('2026-10-30', '2026-11-02')).toBe(3)
  })

  it('is null for a bad date', () => {
    expect(daysBetween('2026-02-30', '2026-03-01')).toBeNull()
  })
})

describe('formatDuration', () => {
  it.each([
    ['2026-03-03', '2026-03-03', 'Took 1 day'],
    ['2026-03-03', '2026-03-04', 'Took 1 day'],
    ['2026-03-03', '2026-03-08', 'Took 5 days'],
    ['2026-03-01', '2026-03-14', 'Took 13 days'],
    ['2026-03-01', '2026-03-15', 'Took 2 weeks'],
    ['2026-03-01', '2026-05-09', 'Took 10 weeks'],
    ['2026-03-01', '2026-05-10', 'Took about 2 months'],
    ['2025-01-10', '2026-01-10', 'Took about 12 months'],
  ])('%s to %s → %s', (from, to, words) => {
    expect(formatDuration(from, to)).toBe(words)
  })

  it('is empty without both dates or when the finish comes first', () => {
    expect(formatDuration(null, '2026-03-03')).toBe('')
    expect(formatDuration('2026-03-03', null)).toBe('')
    expect(formatDuration('2026-03-05', '2026-03-03')).toBe('')
  })
})

describe('formatSavedAt', () => {
  // Some ICU versions put a narrow no-break space before AM/PM.
  const saved = (ms: number, now: Date) => formatSavedAt(ms, now).replace(/\s/g, ' ')
  const now = new Date(2026, 11, 2, 15, 0)

  it('shows only the time for today', () => expect(saved(new Date(2026, 11, 2, 10, 42).getTime(), now)).toBe('10:42 AM'))
  it('says yesterday', () => expect(saved(new Date(2026, 11, 1, 21, 5).getTime(), now)).toBe('yesterday at 9:05 PM'))
  it('shows the day for older copies', () => expect(saved(new Date(2026, 10, 20, 8, 0).getTime(), now)).toBe('Nov 20 at 8:00 AM'))
  it('adds the year for last year', () => expect(saved(new Date(2025, 11, 30, 12, 0).getTime(), now)).toBe('Dec 30, 2025 at 12:00 PM'))
  it('counts yesterday across a new year', () =>
    expect(saved(new Date(2025, 11, 31, 18, 30).getTime(), new Date(2026, 0, 1, 9, 0))).toBe('yesterday at 6:30 PM'))
})
