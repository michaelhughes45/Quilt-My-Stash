import { afterEach, describe, expect, it, vi } from 'vitest'
import { formatDay, isDateStr, localToday } from './dates'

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
