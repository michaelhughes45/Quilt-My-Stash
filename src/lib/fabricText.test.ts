import { describe, expect, it } from 'vitest'
import { fabricFree, fabricKicker, fabricMeta, fabricQty, fabricSummary, fabricTitle } from './fabricText'

const yardage = {
  kind: 'yardage' as const,
  precutType: null,
  name: 'Navy flannel',
  fabricType: 'Flannel',
  collection: 'Cozy',
  maker: 'Robert Kaufman',
  qty: 3,
  available: 2.5,
}
const charm = { ...yardage, kind: 'precut' as const, precutType: 'Charm Pack', name: null, fabricType: null, collection: 'Laguna Sunrise', qty: 2, available: 2 }

describe('fabric words', () => {
  it('titles', () => {
    expect(fabricTitle(yardage)).toBe('Navy flannel')
    expect(fabricTitle(charm)).toBe('Laguna Sunrise')
    expect(fabricTitle({ ...charm, collection: null })).toBe('Charm Pack')
    expect(fabricTitle({ ...charm, collection: null, name: 'Blues' })).toBe('Blues')
  })
  it('kickers', () => {
    expect(fabricKicker(yardage)).toBe('Yardage · Flannel')
    expect(fabricKicker({ ...yardage, fabricType: null })).toBe('Yardage')
    expect(fabricKicker(charm)).toBe('Charm Pack')
  })
  it('meta leaves out a precut collection (it is the title)', () => {
    expect(fabricMeta(yardage)).toBe('Cozy · Robert Kaufman')
    expect(fabricMeta(charm)).toBe('Robert Kaufman')
    expect(fabricMeta({ ...yardage, collection: null, maker: null })).toBe('')
  })
  it('quantities in her words', () => {
    expect(fabricQty(yardage, 1.5)).toBe('1 ½ yd')
    expect(fabricQty(charm, 1)).toBe('1 pack')
    expect(fabricQty(charm, 2)).toBe('2 packs')
    expect(fabricQty({ kind: 'precut', precutType: 'Fat Quarter' }, 12)).toBe('12 fat quarters')
    expect(fabricQty({ kind: 'precut', precutType: 'Fat Eighth' }, 1)).toBe('1 fat eighth')
  })
  it('free, none and short', () => {
    expect(fabricFree(yardage)).toEqual({ label: 'Free', text: '2 ½ yd' })
    expect(fabricFree({ ...yardage, available: 0.0000001 })).toEqual({ label: 'Free', text: 'None' })
    expect(fabricFree({ ...yardage, available: -0.5 })).toEqual({ label: 'Short by', text: '½ yd' })
  })
  it('summary', () => {
    expect(fabricSummary(yardage)).toBe('Navy flannel, Yardage · Flannel. Have 3 yd, 2 ½ yd free.')
    expect(fabricSummary({ ...yardage, available: 0 })).toBe('Navy flannel, Yardage · Flannel. Have 3 yd, none free.')
    expect(fabricSummary({ ...yardage, available: -1 })).toBe('Navy flannel, Yardage · Flannel. Have 3 yd, short by 1 yd.')
  })
})
