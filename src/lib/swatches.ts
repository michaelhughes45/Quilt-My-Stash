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

/** Colour sets a generated swatch draws from: quilting-cotton colours with a contrasting ground. */
const SWATCH_COLOURS: readonly Required<Pick<Swatch, 'c1' | 'c2' | 'c3' | 'c4' | 'bg'>>[] = [
  { c1: '#2B3A55', c2: '#F4C542', c3: '#5B7DB1', c4: '#E9E4D4', bg: '#E9EEF6' },
  { c1: '#7A2E2E', c2: '#E7C873', c3: '#C2694F', c4: '#F3E2D4', bg: '#FBF1E6' },
  { c1: '#2E6F73', c2: '#E9E4D4', c3: '#7DB46C', c4: '#1F4A4D', bg: '#E3F0EE' },
  { c1: '#E86A92', c2: '#7DB46C', c3: '#F6C1D1', c4: '#8E3B5A', bg: '#FBEFF3' },
  { c1: '#D9A441', c2: '#5A4632', c3: '#F2D58E', c4: '#8A6420', bg: '#FAF2DE' },
  { c1: '#3A6EA5', c2: '#FFFFFF', c3: '#A9C4E2', c4: '#1E3F66', bg: '#EAF1F9' },
  { c1: '#5E7D4A', c2: '#EFE3C8', c3: '#A3B97F', c4: '#34472A', bg: '#EEF2E4' },
  { c1: '#8A5A9E', c2: '#F2D3E8', c3: '#C3A2D1', c4: '#4F2F5E', bg: '#F4ECF7' },
  { c1: '#C8553D', c2: '#F4E3B5', c3: '#E9967A', c4: '#6E2A1C', bg: '#FBEDE6' },
  { c1: '#4A4E69', c2: '#C9ADA7', c3: '#9A8C98', c4: '#22223B', bg: '#F2E9E4' },
  { c1: '#1B998B', c2: '#FFFD82', c3: '#7FD1C4', c4: '#0E5E55', bg: '#E5F6F3' },
  { c1: '#B5838D', c2: '#FFCDB2', c3: '#E5989B', c4: '#6D6875', bg: '#FDF0EA' },
]

const SWATCH_PATTERNS: readonly SwatchPattern[] = [
  'solid',
  'dots',
  'stripes',
  'gingham',
  'plaid',
  'floral',
  'blocks',
  'quilted',
  'stars',
]

/** 32-bit FNV-1a: a small, fast, steady hash so the same id always gives the same swatch. */
function hash(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** A fabric's swatch, worked out from its id: the same fabric always gets the same pattern and colours. */
export function swatchForId(id: string): Swatch {
  const h = hash(id)
  const colours = SWATCH_COLOURS[h % SWATCH_COLOURS.length]
  const p = SWATCH_PATTERNS[Math.floor(h / SWATCH_COLOURS.length) % SWATCH_PATTERNS.length]
  return { p, ...colours }
}

/** The parts of a project's items the patchwork needs. */
export interface PatchworkItem {
  component: string
  allocations: readonly { id: string; fabricId: string | null; fabricSnapshot: string | null }[]
}

/**
 * The swatches for a project's patchwork (prototype `projSwatches`): each fabric set aside, once,
 * in item order. The first background fabric becomes the checkered background; batting is left
 * out (nobody sees it). A deleted fabric keeps a steady swatch from its saved name.
 */
export function projectSwatches(items: readonly PatchworkItem[]): { swatches: Swatch[]; background: Swatch | null } {
  const swatches: Swatch[] = []
  const seen = new Set<string>()
  let background: Swatch | null = null
  for (const item of items) {
    if (item.component === 'batting') continue
    for (const a of item.allocations) {
      const key = a.fabricId ?? a.fabricSnapshot ?? a.id
      const swatch = swatchForId(key)
      if (item.component === 'background' && !background) {
        background = swatch
        seen.add(key)
        continue
      }
      if (seen.has(key)) continue
      seen.add(key)
      swatches.push(swatch)
    }
  }
  return { swatches, background }
}
