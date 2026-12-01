// The words on a project card (prototype `updateProjList`).

import type { Project } from '../types/projects'
import { formatDay, formatDuration } from './dates'
import { STATUS_WORDS } from './filters'
import { PROJECT_TYPES } from './projectTypes'
import { progressText } from './stash'

type ProjectDates = Pick<Project, 'status' | 'dateStarted' | 'dateFinished'>

/** "Finished Nov 12 · Took 3 weeks", "Started Mar 3" or "Not started yet". */
export function projectDatesText(p: ProjectDates, now?: Date): string {
  if (p.status === 'finished') {
    const finished = p.dateFinished ? `Finished ${formatDay(p.dateFinished, { now })}` : 'Finished'
    const took = formatDuration(p.dateStarted, p.dateFinished)
    return took ? `${finished} · ${took}` : finished
  }
  return p.dateStarted ? `Started ${formatDay(p.dateStarted, { now })}` : 'Not started yet'
}

/** "backing, binding": the items still needing fabric, in lower case like the prototype. */
export function stillNeedText(labels: readonly string[]): string {
  return labels.map((l) => l.toLocaleLowerCase('en-US')).join(', ')
}

/** What a screen reader says for the whole card: "Sunrise Lap Quilt. Quilt, In progress. Started Mar 3. 4 of 6 items have fabric." */
export function projectSummary(p: Project, now?: Date): string {
  const parts = [p.name, `${PROJECT_TYPES[p.type].label}, ${STATUS_WORDS[p.status]}`, projectDatesText(p, now)]
  if (p.status !== 'finished' && p.progress.total > 0) {
    parts.push(progressText(p.progress))
    parts.push(p.stillNeedLabels.length ? `Still need: ${stillNeedText(p.stillNeedLabels)}` : 'Everything is ready')
  }
  return `${parts.join('. ')}.`
}
