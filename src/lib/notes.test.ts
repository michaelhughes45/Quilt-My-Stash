import { describe, expect, it } from 'vitest'
import { noteDateText } from './notes'

// Built from local parts, so the tests pass in any time zone.
const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min).toISOString()
const now = new Date(2026, 11, 2, 9)

describe('noteDateText', () => {
  it('shows the day it was written', () => {
    expect(noteDateText({ createdAt: at(2026, 3, 3), updatedAt: at(2026, 3, 3) }, now)).toBe('Mar 3')
  })

  it('adds the year for another year', () => {
    expect(noteDateText({ createdAt: at(2025, 11, 12), updatedAt: at(2025, 11, 12) }, now)).toBe('Nov 12, 2025')
  })

  it('says when it was edited on a later day', () => {
    expect(noteDateText({ createdAt: at(2026, 3, 3), updatedAt: at(2026, 3, 5) }, now)).toBe('Mar 3 · edited Mar 5')
  })

  it('an edit the same day does not count, even late at night', () => {
    expect(noteDateText({ createdAt: at(2026, 3, 3, 0, 5), updatedAt: at(2026, 3, 3, 23, 55) }, now)).toBe('Mar 3')
  })

  it('uses the local day, not the UTC one', () => {
    // 11:30 pm here is already the next day in UTC for anyone west of Greenwich.
    expect(noteDateText({ createdAt: at(2026, 3, 3, 23, 30), updatedAt: at(2026, 3, 3, 23, 30) }, now)).toBe('Mar 3')
  })

  it('is blank for a bad timestamp', () => {
    expect(noteDateText({ createdAt: 'nope', updatedAt: 'nope' }, now)).toBe('')
  })
})
