import { describe, expect, it } from 'vitest'
import { EMPTY_PATCH_SWATCH, FALLBACK_SWATCH, PRESET_SWATCHES, patchwork, projectSwatches, swatchCss, swatchForId, type Swatch } from './swatches'

const KEYS = ['backgroundColor', 'backgroundImage', 'backgroundPosition', 'backgroundSize']

describe('swatchCss', () => {
  it('draws a solid as a plain colour', () => {
    expect(swatchCss({ p: 'solid', c1: '#F0B9C6' })).toEqual({
      backgroundColor: '#F0B9C6',
      backgroundImage: 'none',
      backgroundSize: 'auto',
      backgroundPosition: '0 0',
    })
  })

  it('uses the fallback swatch when there is none', () => {
    expect(swatchCss(null)).toEqual(swatchCss(FALLBACK_SWATCH))
    expect(swatchCss(undefined).backgroundColor).toBe('#C9CCD3')
  })

  it.each<[Swatch, string, string]>([
    [{ p: 'dots', c1: '#fff', bg: '#5B7DB1' }, '#5B7DB1', 'radial-gradient(#fff 22%'],
    [{ p: 'stripes', c1: '#B8312F', c2: '#F4F1E8' }, '#B8312F', 'repeating-linear-gradient(90deg, #B8312F 0 8px, #F4F1E8 8px 16px)'],
    [{ p: 'gingham', c1: '#C8312B' }, '#fff', 'color-mix(in srgb, #C8312B 53%, transparent)'],
    [{ p: 'plaid', c1: '#22325A', c2: '#5D7BC0' }, '#22325A', 'color-mix(in srgb, #5D7BC0 60%, transparent)'],
    [{ p: 'floral', c1: '#F2A65A', c2: '#3FA7B5', bg: '#FCE8D0' }, '#FCE8D0', '#3FA7B5 0 13%'],
    [
      { p: 'blocks', c1: '#E94F64', c2: '#F6C445', c3: '#3BA2D8', c4: '#5BBF6A' },
      '#E94F64',
      'conic-gradient(#E94F64 0 25%, #F6C445 0 50%, #3BA2D8 0 75%, #5BBF6A 0)',
    ],
    [{ p: 'quilted', c1: '#D5CDB8', bg: '#F1ECE0' }, '#F1ECE0', 'repeating-linear-gradient(-45deg, #D5CDB8'],
    [{ p: 'stars', c1: '#fff', c2: '#D9E8DF', bg: '#2F6B4F' }, '#2F6B4F', 'radial-gradient(#D9E8DF 10%'],
  ])('draws %o', (swatch, color, imagePart) => {
    const css = swatchCss(swatch)
    expect(css.backgroundColor).toBe(color)
    expect(css.backgroundImage).toContain(imagePart)
  })

  it('fills in default colours that are left out', () => {
    expect(swatchCss({ p: 'blocks', c1: '#111' }).backgroundImage).toBe('conic-gradient(#111 0 25%, #fff 0 50%, #888 0 75%, #444 0)')
    expect(swatchCss({ p: 'dots', c1: '#111' }).backgroundColor).toBe('#fff')
  })

  it('offsets the second layer of stars', () => {
    expect(swatchCss({ p: 'stars', c1: '#fff' }).backgroundPosition).toBe('0 0, 9px 9px')
  })

  it('always returns the same four properties, for every pattern', () => {
    for (const s of [...PRESET_SWATCHES, EMPTY_PATCH_SWATCH, FALLBACK_SWATCH]) expect(Object.keys(swatchCss(s)).sort()).toEqual(KEYS)
  })
})

describe('patchwork', () => {
  const a: Swatch = { p: 'solid', c1: '#a00' }
  const b: Swatch = { p: 'solid', c1: '#0b0' }
  const bg: Swatch = { p: 'solid', c1: '#eee' }
  const colors = (cells: { backgroundColor: string }[]) => cells.map((c) => c.backgroundColor)

  it('makes cols × rows squares (6 × 4 by default)', () => {
    expect(patchwork([a])).toHaveLength(24)
    expect(patchwork([a], 8, 4)).toHaveLength(32)
    expect(patchwork([a], 0, 4)).toEqual([])
  })

  it('repeats the fabrics in order', () => {
    expect(colors(patchwork([a, b], 3, 2))).toEqual(['#a00', '#0b0', '#a00', '#0b0', '#a00', '#0b0'])
  })

  it('puts the background fabric on every other square, like a checkerboard', () => {
    expect(colors(patchwork([a, b], 3, 2, bg))).toEqual(['#a00', '#eee', '#0b0', '#eee', '#a00', '#eee'])
  })

  it('uses a plain quilted square when there are no fabrics', () => {
    expect(patchwork([], 2, 1)).toEqual([swatchCss(EMPTY_PATCH_SWATCH), swatchCss(EMPTY_PATCH_SWATCH)])
  })

  it('still checkers in the background when it is the only fabric given', () => {
    expect(colors(patchwork([], 2, 1, bg))).toEqual(['#e6e9ef', '#eee'])
  })
})

describe('swatchForId', () => {
  it('gives the same swatch for the same id every time', () => {
    const id = '3f1c2a8e-0b7d-4c55-9e21-6a4b8d2f1e90'
    expect(swatchForId(id)).toEqual(swatchForId(id))
  })

  it('spreads ids across patterns and colours', () => {
    const ids = Array.from({ length: 200 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`)
    const swatches = ids.map(swatchForId)
    expect(new Set(swatches.map((s) => s.p)).size).toBe(9)
    expect(new Set(swatches.map((s) => s.c1)).size).toBe(12)
  })

  it('always returns a full swatch that swatchCss can draw', () => {
    const s = swatchForId('')
    expect(s.c1).toMatch(/^#/)
    expect(swatchCss(s).backgroundColor).toMatch(/^#/)
  })
})

describe('projectSwatches', () => {
  const alloc = (id: string, fabricId: string | null, fabricSnapshot: string | null = null) => ({ id, fabricId, fabricSnapshot })

  it('gives each fabric once, in item order', () => {
    const { swatches, background } = projectSwatches([
      { component: 'precut_yardage', allocations: [alloc('a1', 'f1'), alloc('a2', 'f2')] },
      { component: 'binding', allocations: [alloc('a3', 'f1')] },
    ])
    expect(swatches).toEqual([swatchForId('f1'), swatchForId('f2')])
    expect(background).toBeNull()
  })

  it('makes the first background fabric the background and leaves out batting', () => {
    const { swatches, background } = projectSwatches([
      { component: 'background', allocations: [alloc('a1', 'bg1'), alloc('a2', 'bg2')] },
      { component: 'batting', allocations: [alloc('a3', 'bat')] },
      { component: 'backing', allocations: [alloc('a4', 'f9')] },
    ])
    expect(background).toEqual(swatchForId('bg1'))
    expect(swatches).toEqual([swatchForId('bg2'), swatchForId('f9')])
  })

  it('keeps a steady swatch for a deleted fabric from its saved name', () => {
    const { swatches } = projectSwatches([{ component: 'backing', allocations: [alloc('a1', null, 'Charm Pack · Laguna')] }])
    expect(swatches).toEqual([swatchForId('Charm Pack · Laguna')])
  })

  it('is empty for a project with no fabric yet', () => {
    expect(projectSwatches([{ component: 'backing', allocations: [] }])).toEqual({ swatches: [], background: null })
  })
})
