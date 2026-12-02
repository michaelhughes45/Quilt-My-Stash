import { describe, expect, it } from 'vitest'
import type { Project } from '../types/projects'
import { projectDatesText, projectSummary, stillNeedText } from './projectText'

const now = new Date(2026, 5, 1)

function project(over: Partial<Project> = {}): Project {
  return {
    id: 'p1',
    name: 'Sunrise Lap Quilt',
    type: 'quilt',
    status: 'in_progress',
    finishedSize: '60" x 72"',
    blockSize: null,
    mainImageId: null,
    dateStarted: '2026-03-03',
    dateFinished: null,
    components: [],
    progress: { covered: 4, total: 6 },
    stillNeedLabels: ['Backing', 'Binding'],
    noteText: '',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...over,
  }
}

describe('projectDatesText', () => {
  it('says when it started, or that it has not', () => {
    expect(projectDatesText(project(), now)).toBe('Started Mar 3')
    expect(projectDatesText(project({ status: 'planned', dateStarted: null }), now)).toBe('Not started yet')
  })

  it('says when it finished and how long it took', () => {
    const p = project({ status: 'finished', dateStarted: '2025-09-01', dateFinished: '2025-11-12' })
    expect(projectDatesText(p, now)).toBe('Finished Nov 12, 2025 · Took about 2 months')
    expect(projectDatesText(project({ status: 'finished', dateStarted: null, dateFinished: '2026-05-02' }), now)).toBe('Finished May 2')
  })
})

describe('stillNeedText', () => {
  it('lists the items in lower case', () => {
    expect(stillNeedText(['Backing', 'Handles'])).toBe('backing, handles')
  })
})

describe('projectSummary', () => {
  it('reads an ongoing card aloud', () => {
    expect(projectSummary(project(), now)).toBe(
      'Sunrise Lap Quilt. Quilt, In progress. Started Mar 3. 4 of 6 items have fabric. Still need: backing, binding.',
    )
  })

  it('says when everything is ready', () => {
    expect(projectSummary(project({ progress: { covered: 2, total: 2 }, stillNeedLabels: [] }), now)).toContain('Everything is ready.')
  })

  it('leaves out the progress on a finished card', () => {
    const p = project({ status: 'finished', type: 'bag', name: 'Tote', dateStarted: '2026-05-01', dateFinished: '2026-05-08' })
    expect(projectSummary(p, now)).toBe('Tote. Bag, Finished. Finished May 8 · Took 7 days.')
  })
})
