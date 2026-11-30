/**
 * Generated fabric swatches (stand-ins for fabric photos), ported from the prototype's `swatchCss` and
 * `patchwork`. Pure: returns style objects that React can put straight on an element.
 */

export type SwatchPattern =
  | 'solid'
  | 'dots'
  | 'stripes'
  | 'gingham'
  | 'plaid'
  | 'floral'
  | 'blocks'
  | 'quilted'
  | 'stars'

export interface Swatch {
  p: SwatchPattern
  c1: string
  c2?: string
  c3?: string
  c4?: string
  /** Ground colour behind the pattern (dots, floral, quilted, stars). */
  bg?: string
}

/** The same four properties every time, so React never mixes a shorthand with its longhands. */
export interface SwatchStyle {
  backgroundColor: string
  backgroundImage: string
  backgroundSize: string
  backgroundPosition: string
}

/** Shown when a fabric has no swatch yet. */
export const FALLBACK_SWATCH: Swatch = { p: 'solid', c1: '#C9CCD3' }

/** Shown in a patchwork that has no fabric to draw from. */
export const EMPTY_PATCH_SWATCH: Swatch = { p: 'quilted', c1: '#c6cbd6', bg: '#e6e9ef' }

/** Ready-made swatches (prototype `PRESETS`). */
export const PRESET_SWATCHES: readonly Swatch[] = [
  { p: 'dots', c1: '#ffffff', bg: '#5B7DB1' },
  { p: 'floral', c1: '#E86A92', c2: '#7DB46C', bg: '#FBEFF3' },
  { p: 'stripes', c1: '#2E6F73', c2: '#E9E4D4' },
  { p: 'gingham', c1: '#3A6EA5' },
  { p: 'solid', c1: '#D9A441' },
  { p: 'plaid', c1: '#7A2E2E', c2: '#E7C873' },
  { p: 'stars', c1: '#F4C542', c2: '#ffffff', bg: '#2B3A55' },
]

/** A colour at some opacity, for any CSS colour (the prototype appended hex alpha, which only works on #rrggbb). */
const fade = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`

function style(backgroundColor: string, backgroundImage = 'none', backgroundSize = 'auto', backgroundPosition = '0 0'): SwatchStyle {
  return { backgroundColor, backgroundImage, backgroundSize, backgroundPosition }
}

/** The CSS background for one swatch. */
export function swatchCss(swatch: Swatch | null | undefined): SwatchStyle {
  const { p, c1, c2 = '#fff', c3 = '#888', c4 = '#444', bg = '#fff' } = swatch ?? FALLBACK_SWATCH
  switch (p) {
    case 'dots':
      return style(bg, `radial-gradient(${c1} 22%, transparent 25%)`, '12px 12px')
    case 'stripes':
      return style(c1, `repeating-linear-gradient(90deg, ${c1} 0 8px, ${c2} 8px 16px)`)
    case 'gingham':
      return style(
        '#fff',
        `linear-gradient(90deg, ${fade(c1, 53)} 50%, transparent 50%), linear-gradient(${fade(c1, 53)} 50%, transparent 50%)`,
        '14px 14px',
      )
    case 'plaid':
      return style(
        c1,
        `repeating-linear-gradient(0deg, ${fade(c2, 60)} 0 3px, transparent 3px 14px), repeating-linear-gradient(90deg, ${fade(c2, 60)} 0 3px, transparent 3px 14px)`,
      )
    case 'floral':
      return style(
        bg,
        `radial-gradient(circle at 30% 30%, ${c1} 0 18%, transparent 20%), radial-gradient(circle at 75% 72%, ${c2} 0 13%, transparent 15%)`,
        '24px 24px',
      )
    case 'blocks':
      return style(c1, `conic-gradient(${c1} 0 25%, ${c2} 0 50%, ${c3} 0 75%, ${c4} 0)`, '22px 22px')
    case 'quilted':
      return style(
        bg,
        `repeating-linear-gradient(45deg, ${c1} 0 1px, transparent 1px 10px), repeating-linear-gradient(-45deg, ${c1} 0 1px, transparent 1px 10px)`,
      )
    case 'stars':
      return style(bg, `radial-gradient(${c1} 15%, transparent 18%), radial-gradient(${c2} 10%, transparent 13%)`, '18px 18px', '0 0, 9px 9px')
    default:
      return style(c1)
  }
}

/**
 * The squares of a patchwork picture, row by row (`cols × rows` of them). The fabrics repeat in order;
 * with a `background` swatch, every other square (checkerboard) is the background fabric.
 */
export function patchwork(swatches: readonly Swatch[], cols = 6, rows = 4, background?: Swatch | null): SwatchStyle[] {
  const list = swatches.length ? swatches : [EMPTY_PATCH_SWATCH]
  const cells: SwatchStyle[] = []
  let k = 0
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const useBackground = background && (r + c) % 2 === 1
      cells.push(swatchCss(useBackground ? background : list[k++ % list.length]))
    }
  return cells
}
