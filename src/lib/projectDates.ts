import type { ProjectStatus } from '../types/projects.js'

export interface ProjectDates {
  status: ProjectStatus
  dateStarted: string | null
  dateFinished: string | null
}

/**
 * Automatic dates (PLAN.md "Automatic dates") when the status changes. `today` is the browser's date.
 * - Planned: no dates (moving back clears them).
 * - In progress: started today if it has no start date; the finish date is cleared.
 * - Finished: finished today, and started today too if it never had a start date (prototype `finishProject`).
 * The same status leaves the dates as they are.
 */
export function applyStatusChange(project: ProjectDates, status: ProjectStatus, today: string): ProjectDates {
  if (status === project.status) return { ...project }
  switch (status) {
    case 'planned':
      return { status, dateStarted: null, dateFinished: null }
    case 'in_progress':
      return { status, dateStarted: project.dateStarted ?? today, dateFinished: null }
    case 'finished':
      return { status, dateStarted: project.dateStarted ?? today, dateFinished: today }
  }
}

/** Dates typed by hand on the info form. Left out or empty = keep the automatic date. */
export interface DateEdits {
  dateStarted?: string | null
  dateFinished?: string | null
}

/**
 * The status change, then her own dates on top (to backfill older projects). A date only sticks
 * where the status has it: a planned project has no dates, and only a finished one has a finish date.
 */
export function applyProjectEdit(project: ProjectDates, status: ProjectStatus, edits: DateEdits, today: string): ProjectDates {
  const next = applyStatusChange(project, status, today)
  if (next.status !== 'planned' && edits.dateStarted) next.dateStarted = edits.dateStarted
  if (next.status === 'finished' && edits.dateFinished) next.dateFinished = edits.dateFinished
  return next
}

/** True when both dates are set and the finish is before the start. `YYYY-MM-DD` strings compare in date order. */
export function finishedBeforeStarted({ dateStarted, dateFinished }: ProjectDates): boolean {
  return dateStarted !== null && dateFinished !== null && dateFinished < dateStarted
}
