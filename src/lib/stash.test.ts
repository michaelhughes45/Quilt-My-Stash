import { describe, expect, it } from 'vitest'
import type { ComponentKey } from './projectTypes'
import { assignedQty, hasAmount, isCovered, progressText, projectProgress, stillNeed, stillNeedLabels } from './stash'

const item = (qtyNeeded: number | null, ...assigned: number[]) => ({ qtyNeeded, allocations: assigned.map((qty) => ({ qty })) })
const named = (component: ComponentKey, qtyNeeded: number | null, ...assigned: number[]) => ({
  component,
  label: null,
  ...item(qtyNeeded, ...assigned),
})

describe('assignedQty', () => {
  it('adds up every fabric set aside', () => {
    expect(assignedQty(item(4))).toBe(0)
    expect(assignedQty(item(4, 2.25))).toBe(2.25)
    expect(assignedQty(item(4, 1.5, 0.75, 0.125))).toBe(2.375)
  })

  it('doesn’t drift on eighths and thirds', () => {
    expect(assignedQty(item(1, 0.125, 0.125, 0.125, 0.125, 0.125, 0.125, 0.125, 0.125))).toBe(1)
    expect(assignedQty(item(1, 0.333, 0.333, 0.333))).toBe(0.999)
  })
})

describe('stillNeed = max(0, needed − assigned)', () => {
  it.each([
    [4, [2.25], 1.75],
    [4, [], 4],
    [2, [2], 0],
    [0.5, [0.75], 0],
    [1, [0.333, 0.333, 0.333], 0],
    [0.667, [0.333, 0.333], 0],
    [1, [0.875], 0.125],
    [1, [0.95], 0],
    [2.5, [1.25, 1.25], 0],
  ])('needs %s with %j set aside → %s', (needed, assigned, left) => {
    expect(stillNeed(item(needed, ...assigned))).toBe(left)
  })

  it('no amount set (blank or 0) → 0', () => {
    expect(stillNeed(item(null))).toBe(0)
    expect(stillNeed(item(0))).toBe(0)
    expect(stillNeed(item(null, 1))).toBe(0)
  })
})

describe('hasAmount / isCovered', () => {
  it('an amount must be filled in and more than 0', () => {
    expect(hasAmount(item(null))).toBe(false)
    expect(hasAmount(item(0))).toBe(false)
    expect(hasAmount(item(0.125))).toBe(true)
  })

  it('covered when all of it is set aside (or more)', () => {
    expect(isCovered(item(2, 2))).toBe(true)
    expect(isCovered(item(2, 3))).toBe(true)
    expect(isCovered(item(2, 1))).toBe(false)
    expect(isCovered(item(2))).toBe(false)
  })

  it('thirds that add up to the amount cover it (0.999 of 1)', () => {
    expect(isCovered(item(1, 0.333, 0.333, 0.333))).toBe(true)
    expect(projectProgress([item(1, 0.333, 0.333, 0.333), item(1, 0.875)])).toEqual({ covered: 1, total: 2 })
  })

  it('an item with no amount is never covered, even with fabric set aside', () => {
    expect(isCovered(item(null))).toBe(false)
    expect(isCovered(item(null, 1))).toBe(false)
    expect(isCovered(item(0))).toBe(false)
  })
})

describe('projectProgress / progressText', () => {
  // The prototype's Sunrise Lap Quilt: precut, background, batting covered; backing short; binding none.
  const sunrise = [item(2, 2), item(2.5, 2.5), item(4, 2.25), item(0.5), item(2, 2)]

  it('counts covered items', () => {
    expect(projectProgress(sunrise)).toEqual({ covered: 3, total: 5 })
    expect(projectProgress([])).toEqual({ covered: 0, total: 0 })
  })

  it('says it in words', () => {
    expect(progressText({ covered: 4, total: 6 })).toBe('4 of 6 items have fabric')
    expect(progressText({ covered: 0, total: 1 })).toBe('0 of 1 item has fabric')
  })
})

describe('stillNeedLabels', () => {
  it('names partly covered, uncovered and amount-not-set items, in order', () => {
    expect(
      stillNeedLabels([
        named('precut_yardage', 2, 2),
        named('backing', 4, 2.25),
        named('binding', 0.5),
        named('batting', null),
        { component: 'other', label: 'Handles', ...item(1) },
      ]),
    ).toEqual(['Backing', 'Binding', 'Batting', 'Handles'])
  })

  it('nothing when everything is covered', () => {
    expect(stillNeedLabels([named('backing', 1, 1)])).toEqual([])
  })
})
