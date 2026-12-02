/**
 * The prototype's sample stash (`seed()` in prototype/sewing-stash.html), as the fabric form
 * would send it. Swatches aren't stored (they're generated on the front end). `key` is the
 * prototype's id, used by the sample projects below (the fabric schema drops it).
 */
export const SEED_CATEGORIES = ['Christmas', 'Children', 'Patriotic', 'Floral', 'Neutrals', 'Fall']

export const SEED_FABRICS = [
  { key: 'f1', kind: 'precut', precutType: 'Charm Pack', collection: 'Laguna Sunrise', maker: 'Moda', qty: 2, categoryNames: ['Floral'], notes: 'Bought at the spring guild sale.', dateAdded: '2026-04-12' },
  { key: 'f2', kind: 'precut', precutType: 'Jelly Roll', collection: 'Stars & Stripes', maker: 'Moda', qty: 1, categoryNames: ['Patriotic'], dateAdded: '2026-06-01' },
  { key: 'f3', kind: 'precut', precutType: 'Layer Cake', collection: 'Winter Wonderland', maker: 'Riley Blake', qty: 1, categoryNames: ['Christmas'], dateAdded: '2025-11-28' },
  { key: 'f4', kind: 'precut', precutType: 'Fat Quarter', collection: 'Kona Solids – Brights', maker: 'Robert Kaufman', qty: 12, categoryNames: ['Children'], notes: 'Assorted bright solids.', dateAdded: '2026-02-20' },
  { key: 'f5', kind: 'yardage', name: 'Navy flannel', fabricType: 'Flannel', maker: 'Shannon Fabrics', qty: 3, categoryNames: ['Children'], dateAdded: '2026-03-05' },
  { key: 'f6', kind: 'yardage', name: 'Cream tonal background', fabricType: 'Cotton', collection: 'Bella Solids', maker: 'Moda', qty: 4.5, categoryNames: ['Neutrals'], notes: 'Goes with almost everything.', dateAdded: '2026-01-15' },
  { key: 'f7', kind: 'yardage', name: 'Red gingham', fabricType: 'Cotton', qty: 0.75, categoryNames: ['Christmas', 'Patriotic'], dateAdded: '2025-12-02' },
  { key: 'f8', kind: 'yardage', name: 'Grey dots wide backing', fabricType: 'Wide backing', collection: '108" wide', maker: 'Riley Blake', qty: 2.25, categoryNames: ['Neutrals'], dateAdded: '2026-07-19' },
  { key: 'f9', kind: 'precut', precutType: 'Honey Bun', collection: 'Harvest Moon', maker: 'Windham', qty: 1, categoryNames: ['Fall'], dateAdded: '2026-09-30' },
  { key: 'f10', kind: 'yardage', name: 'Warm & Natural batting', fabricType: 'Batting', maker: 'The Warm Company', qty: 3, categoryNames: [], notes: 'Off the 90" roll.', dateAdded: '2026-05-10' },
  { key: 'f11', kind: 'yardage', name: 'Blush minky', fabricType: 'Minky', collection: 'Cuddle', maker: 'Shannon Fabrics', qty: 1.5, categoryNames: ['Children'], dateAdded: '2026-10-11' },
]

type SeedAllocation = { fabric: string; qty: number } | { snapshot: string; qty: number }

export interface SeedProject {
  name: string
  type: 'quilt' | 'runner' | 'pillow' | 'bag'
  status: 'planned' | 'in_progress' | 'finished'
  finishedSize: string
  blockSize: string | null
  dateStarted: string | null
  dateFinished: string | null
  /** "Last updated", so the cards sort like the prototype's. */
  updated: string
  components: { component: string; qtyNeeded: number | null; allocations: SeedAllocation[] }[]
  /** The prototype's sample notes, with the day each was written. */
  notes: { body: string; created: string }[]
}

const item = (component: string, qtyNeeded: number | null, ...allocations: SeedAllocation[]) => ({ component, qtyNeeded, allocations })

/**
 * The prototype's sample projects. Red gingham (f7) is set aside for two projects, 1 yd in all
 * of its ¾ yd, so the stash shows it short with both project names. The finished projects' fabric
 * is already gone from the stash: their rows keep only what was used (fabric_id null, a snapshot).
 */
export const SEED_PROJECTS: SeedProject[] = [
  {
    name: 'Sunrise Lap Quilt', type: 'quilt', status: 'in_progress', finishedSize: '60" x 72"', blockSize: '12"',
    dateStarted: '2026-09-14', dateFinished: null, updated: '2026-11-12',
    components: [
      item('precut_yardage', 2, { fabric: 'f1', qty: 2 }),
      item('background', 2.5, { fabric: 'f6', qty: 2.5 }),
      item('backing', 4, { fabric: 'f8', qty: 2.25 }),
      item('binding', 0.5),
      item('batting', 2, { fabric: 'f10', qty: 2 }),
    ],
    notes: [
      { body: 'Ohio Star pattern from the guild book. 30 blocks, 5 across and 6 down.', created: '2026-09-14' },
      { body: 'The grey dots are a little short for the backing. Maybe piece in a strip of leftover charms?', created: '2026-10-02' },
    ],
  },
  {
    name: 'Baby Bear Quilt', type: 'quilt', status: 'in_progress', finishedSize: '40" x 40"', blockSize: '8"',
    dateStarted: '2026-10-28', dateFinished: null, updated: '2026-11-18',
    components: [
      item('precut_yardage', 6, { fabric: 'f4', qty: 6 }),
      item('background', 1.5, { fabric: 'f6', qty: 1.5 }),
      item('backing', 1.75, { fabric: 'f11', qty: 1.5 }),
      item('border', 0.75),
      item('binding', 0.5, { fabric: 'f5', qty: 0.5 }),
      item('batting', 1.5),
    ],
    notes: [{ body: 'For the new baby in March. Keep it soft, minky on the back.', created: '2026-10-28' }],
  },
  {
    name: 'Fourth of July Table Runner', type: 'runner', status: 'planned', finishedSize: '16" x 48"', blockSize: '8"',
    dateStarted: null, dateFinished: null, updated: '2026-10-20',
    components: [
      item('precut_yardage', 1, { fabric: 'f2', qty: 1 }),
      item('backing', 0.75),
      item('binding', 0.5, { fabric: 'f7', qty: 0.5 }),
      item('batting', 0.75, { fabric: 'f10', qty: 0.75 }),
    ],
    notes: [],
  },
  {
    name: 'Christmas Pillow', type: 'pillow', status: 'planned', finishedSize: '18" x 18"', blockSize: null,
    dateStarted: null, dateFinished: null, updated: '2026-11-02',
    components: [
      item('precut_yardage', 1, { fabric: 'f3', qty: 1 }),
      item('backing', 0.5, { fabric: 'f7', qty: 0.5 }),
      item('batting', 0.5),
    ],
    notes: [{ body: 'Gift for the neighbors. Envelope back.', created: '2026-11-02' }],
  },
  {
    name: "Grandkids' Flannel Quilt", type: 'quilt', status: 'finished', finishedSize: '50" x 60"', blockSize: '10"',
    dateStarted: '2026-05-02', dateFinished: '2026-08-20', updated: '2026-08-20',
    components: [
      item('precut_yardage', 8, { snapshot: 'Fat Quarter · Woodland Friends', qty: 8 }),
      item('backing', 3, { snapshot: 'Navy flannel', qty: 3 }),
      item('binding', 0.5, { snapshot: 'Red gingham', qty: 0.5 }),
      item('batting', 2, { snapshot: 'Warm & Natural batting', qty: 2 }),
    ],
    notes: [{ body: 'Gave it to them at the lake. Washed up beautifully.', created: '2026-08-24' }],
  },
  {
    name: 'Farmers Market Tote', type: 'bag', status: 'finished', finishedSize: '15" x 16" x 4"', blockSize: null,
    dateStarted: '2026-03-10', dateFinished: '2026-03-22', updated: '2026-03-22',
    components: [
      item('precut_yardage', 1, { snapshot: 'Charm Pack · Picnic Plaid', qty: 1 }),
      item('backing', 1, { snapshot: 'Natural canvas', qty: 1 }),
      item('interfacing', 1, { snapshot: 'Fusible fleece', qty: 1 }),
      item('batting', 0.5, { snapshot: 'Warm & Natural batting', qty: 0.5 }),
      item('zipper', null),
    ],
    notes: [],
  },
]
