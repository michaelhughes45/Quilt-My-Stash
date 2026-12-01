import { describe, expect, it } from 'vitest'
import { applyProjectEdit, applyStatusChange, finishedBeforeStarted, type ProjectDates } from './projectDates'

const TODAY = '2026-12-01'
const planned: ProjectDates = { status: 'planned', dateStarted: null, dateFinished: null }
const started: ProjectDates = { status: 'in_progress', dateStarted: '2026-09-14', dateFinished: null }
const finished: ProjectDates = { status: 'finished', dateStarted: '2026-05-02', dateFinished: '2026-08-20' }

describe('applyStatusChange (PLAN.md Automatic dates)', () => {
  it('Start: planned → in progress sets date started to today', () => {
    expect(applyStatusChange(planned, 'in_progress', TODAY)).toEqual({ status: 'in_progress', dateStarted: TODAY, dateFinished: null })
  })

  it('in progress keeps a start date she already has', () => {
    expect(applyStatusChange({ ...planned, dateStarted: '2026-01-02' }, 'in_progress', TODAY).dateStarted).toBe('2026-01-02')
  })

  it('Finish sets date finished to today and keeps the start date', () => {
    expect(applyStatusChange(started, 'finished', TODAY)).toEqual({ status: 'finished', dateStarted: '2026-09-14', dateFinished: TODAY })
  })

  it('finishing a project that was never started starts it today too', () => {
    expect(applyStatusChange(planned, 'finished', TODAY)).toEqual({ status: 'finished', dateStarted: TODAY, dateFinished: TODAY })
  })

  it('moving back to in progress clears the finish date', () => {
    expect(applyStatusChange(finished, 'in_progress', TODAY)).toEqual({ status: 'in_progress', dateStarted: '2026-05-02', dateFinished: null })
  })

  it('moving back to planned clears both dates', () => {
    expect(applyStatusChange(started, 'planned', TODAY)).toEqual(planned)
    expect(applyStatusChange(finished, 'planned', TODAY)).toEqual(planned)
  })

  it('the same status changes nothing (and returns a copy)', () => {
    for (const p of [planned, started, finished]) {
      const next = applyStatusChange(p, p.status, TODAY)
      expect(next).toEqual(p)
      expect(next).not.toBe(p)
    }
  })
})

describe('applyProjectEdit', () => {
  it('her typed start date wins over today', () => {
    expect(applyProjectEdit(planned, 'in_progress', { dateStarted: '2025-10-01' }, TODAY).dateStarted).toBe('2025-10-01')
  })

  it('backfills both dates on a finished project', () => {
    expect(applyProjectEdit(finished, 'finished', { dateStarted: '2025-01-05', dateFinished: '2025-02-01' }, TODAY)).toEqual({
      status: 'finished',
      dateStarted: '2025-01-05',
      dateFinished: '2025-02-01',
    })
  })

  it('blank or left-out dates keep the automatic ones', () => {
    expect(applyProjectEdit(started, 'in_progress', { dateStarted: null }, TODAY).dateStarted).toBe('2026-09-14')
    expect(applyProjectEdit(planned, 'in_progress', {}, TODAY).dateStarted).toBe(TODAY)
  })

  it('a date only sticks where the status has it', () => {
    expect(applyProjectEdit(started, 'planned', { dateStarted: '2026-01-01', dateFinished: '2026-02-01' }, TODAY)).toEqual(planned)
    expect(applyProjectEdit(started, 'in_progress', { dateFinished: '2026-10-01' }, TODAY).dateFinished).toBeNull()
  })

  it('moving a finished project back clears the finish date even if one is typed', () => {
    expect(applyProjectEdit(finished, 'in_progress', { dateFinished: '2026-08-20' }, TODAY).dateFinished).toBeNull()
  })
})

describe('finishedBeforeStarted', () => {
  it.each([
    ['2026-05-02', '2026-04-30', true],
    ['2026-05-02', '2026-05-02', false],
    ['2026-05-02', '2026-08-20', false],
    [null, '2026-08-20', false],
    ['2026-05-02', null, false],
  ])('started %s, finished %s → %s', (dateStarted, dateFinished, before) => {
    expect(finishedBeforeStarted({ status: 'finished', dateStarted, dateFinished })).toBe(before)
  })
})
