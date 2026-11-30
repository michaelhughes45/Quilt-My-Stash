/**
 * The prototype's sample stash (`seed()` in prototype/sewing-stash.html), as the fabric form
 * would send it. Swatches aren't stored (they're generated on the front end). The sample
 * projects come with spec 13.
 */
export const SEED_CATEGORIES = ['Christmas', 'Children', 'Patriotic', 'Floral', 'Neutrals', 'Fall']

export const SEED_FABRICS = [
  { kind: 'precut', precutType: 'Charm Pack', collection: 'Laguna Sunrise', maker: 'Moda', qty: 2, categoryNames: ['Floral'], notes: 'Bought at the spring guild sale.', dateAdded: '2026-04-12' },
  { kind: 'precut', precutType: 'Jelly Roll', collection: 'Stars & Stripes', maker: 'Moda', qty: 1, categoryNames: ['Patriotic'], dateAdded: '2026-06-01' },
  { kind: 'precut', precutType: 'Layer Cake', collection: 'Winter Wonderland', maker: 'Riley Blake', qty: 1, categoryNames: ['Christmas'], dateAdded: '2025-11-28' },
  { kind: 'precut', precutType: 'Fat Quarter', collection: 'Kona Solids – Brights', maker: 'Robert Kaufman', qty: 12, categoryNames: ['Children'], notes: 'Assorted bright solids.', dateAdded: '2026-02-20' },
  { kind: 'yardage', name: 'Navy flannel', fabricType: 'Flannel', maker: 'Shannon Fabrics', qty: 3, categoryNames: ['Children'], dateAdded: '2026-03-05' },
  { kind: 'yardage', name: 'Cream tonal background', fabricType: 'Cotton', collection: 'Bella Solids', maker: 'Moda', qty: 4.5, categoryNames: ['Neutrals'], notes: 'Goes with almost everything.', dateAdded: '2026-01-15' },
  { kind: 'yardage', name: 'Red gingham', fabricType: 'Cotton', qty: 0.75, categoryNames: ['Christmas', 'Patriotic'], dateAdded: '2025-12-02' },
  { kind: 'yardage', name: 'Grey dots wide backing', fabricType: 'Wide backing', collection: '108" wide', maker: 'Riley Blake', qty: 2.25, categoryNames: ['Neutrals'], dateAdded: '2026-07-19' },
  { kind: 'precut', precutType: 'Honey Bun', collection: 'Harvest Moon', maker: 'Windham', qty: 1, categoryNames: ['Fall'], dateAdded: '2026-09-30' },
  { kind: 'yardage', name: 'Warm & Natural batting', fabricType: 'Batting', maker: 'The Warm Company', qty: 3, categoryNames: [], notes: 'Off the 90" roll.', dateAdded: '2026-05-10' },
  { kind: 'yardage', name: 'Blush minky', fabricType: 'Minky', collection: 'Cuddle', maker: 'Shannon Fabrics', qty: 1.5, categoryNames: ['Children'], dateAdded: '2026-10-11' },
]
