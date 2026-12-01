/** The precut dropdown on the fabric form (prototype `PRECUT_TYPES`), then "Something else…". */
export const PRECUT_TYPES = [
  'Jelly Roll',
  'Charm Pack',
  'Layer Cake',
  'Fat Quarter',
  'Fat Eighth',
  'Fat Quarter Petite',
  'Jolly Bar',
  'Honey Bun',
] as const

/** The dropdown value for "Something else…", which shows a text field for her own precut type. */
export const CUSTOM_PRECUT = '__custom'

/** A new precut starts as this. */
export const DEFAULT_PRECUT = 'Charm Pack'

/** Suggestions for the yardage fabric type (prototype `FABRIC_TYPES`); she can type her own. */
export const FABRIC_TYPES = ['Cotton', 'Flannel', 'Minky', 'Batik', 'Linen', 'Wide backing', 'Batting', 'Canvas'] as const

export function isListedPrecut(type: string): boolean {
  return (PRECUT_TYPES as readonly string[]).includes(type)
}
