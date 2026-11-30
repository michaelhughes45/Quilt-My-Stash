/**
 * The made-up stash shown on the Welcome page's "A look inside" cards, taken from the prototype's
 * `seed()`. Static: the numbers below were worked out from the prototype's sample projects.
 */
import type { QtyUnit } from '../types/fabrics'
import type { Swatch } from './swatches'

export interface SampleFabric {
  title: string
  swatch: Swatch
  /** How much she has, and how much isn't spoken for by an unfinished project. */
  qty: number
  free: number
  unit: QtyUnit
  /** For precuts counted as something other than packs ("fat quarter"). */
  itemName?: string
}

const precut = (title: string, swatch: Swatch, qty: number, free: number, itemName?: string): SampleFabric => ({
  title,
  swatch,
  qty,
  free,
  unit: 'precuts',
  itemName,
})
const yardage = (title: string, swatch: Swatch, qty: number, free: number): SampleFabric => ({ title, swatch, qty, free, unit: 'yards' })

const LAGUNA: Swatch = { p: 'floral', c1: '#F2A65A', c2: '#3FA7B5', bg: '#FCE8D0' }
const CREAM: Swatch = { p: 'dots', c1: '#E3D9BF', bg: '#F6F1E3' }
const GREY_DOTS: Swatch = { p: 'dots', c1: '#ffffff', bg: '#8A8F99' }

export const SAMPLE_FABRICS: readonly SampleFabric[] = [
  precut('Laguna Sunrise', LAGUNA, 2, 0),
  precut('Stars & Stripes', { p: 'stripes', c1: '#B8312F', c2: '#F4F1E8' }, 1, 0),
  precut('Winter Wonderland', { p: 'stars', c1: '#ffffff', c2: '#D9E8DF', bg: '#2F6B4F' }, 1, 0),
  precut('Kona Solids, Brights', { p: 'blocks', c1: '#E94F64', c2: '#F6C445', c3: '#3BA2D8', c4: '#5BBF6A' }, 12, 6, 'fat quarter'),
  yardage('Navy flannel', { p: 'plaid', c1: '#22325A', c2: '#5D7BC0' }, 3, 2.5),
  yardage('Cream tonal background', CREAM, 4.5, 0.5),
  yardage('Red gingham', { p: 'gingham', c1: '#C8312B' }, 0.75, 0),
  yardage('Grey dots wide backing', GREY_DOTS, 2.25, 0),
  precut('Harvest Moon', { p: 'floral', c1: '#C46A2B', c2: '#6B8E3D', bg: '#F3DFC1' }, 1, 1),
  yardage('Warm & Natural batting', { p: 'quilted', c1: '#D5CDB8', bg: '#F1ECE0' }, 3, 0.25),
  yardage('Blush minky', { p: 'solid', c1: '#F0B9C6' }, 1.5, 0),
]

/** How many fabrics the "Every fabric you own" fan shows. */
export const FAN_SIZE = 7

/** The fabric the fan starts on: the first one with some free. */
export const FAN_START = 3

/** "Sunrise Lap Quilt": fabric for 3 of its 5 items. */
export const SAMPLE_PROJECT = {
  name: 'Sunrise Lap Quilt',
  covered: 3,
  total: 5,
  stillNeeds: ['backing', 'binding'],
  /** Its fabrics (batting left out), and the background fabric checkered between them. */
  swatches: [LAGUNA, GREY_DOTS] as readonly Swatch[],
  background: CREAM,
}

/** The first three things on the shopping list. */
export const SAMPLE_SHOPPING: readonly { qty: number; unit: QtyUnit; what: string }[] = [
  { qty: 1.75, unit: 'yards', what: 'backing' },
  { qty: 0.5, unit: 'yards', what: 'binding' },
  { qty: 0.25, unit: 'yards', what: 'backing' },
]

export const SAMPLE_NOTE = {
  project: "Grandkids' Flannel Quilt",
  finished: 'Aug 20',
  note: 'Gave it to them at the lake. Washed up beautifully.',
}
