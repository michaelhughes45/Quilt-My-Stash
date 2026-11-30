/**
 * Per-account caps (project-overview.md, "Account limits"). Sign-up is open, so these keep one
 * account from using up the free tiers. Checked in the API before inserting; shared with the UI.
 */
export const LIMITS = {
  fabrics: 5000,
  projects: 500,
  categories: 100,
  componentsPerProject: 50,
  notesPerProject: 200,
  photosPerProject: 30,
  photosPerAccount: 500,
} as const

export type LimitName = keyof typeof LIMITS
