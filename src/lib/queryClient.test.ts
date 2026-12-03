import { afterEach, describe, expect, it } from 'vitest'
import { queryKeys } from './queryKeys'
import {
  forgetOfflineCopy,
  OFFLINE_MAX_AGE,
  offlineBuster,
  offlineOwner,
  persistOptions,
  queryClient,
  setOfflineOwner,
  shouldSaveQuery,
} from './queryClient'

afterEach(() => forgetOfflineCopy())

describe('shouldSaveQuery', () => {
  it('saves her fabrics, projects and an opened project once loaded', () => {
    expect(shouldSaveQuery(queryKeys.fabrics(), true)).toBe(true)
    expect(shouldSaveQuery(queryKeys.projects(), true)).toBe(true)
    expect(shouldSaveQuery(queryKeys.project('p1'), true)).toBe(true)
  })

  it("doesn't save what has never loaded", () => {
    expect(shouldSaveQuery(queryKeys.fabrics(), false)).toBe(false)
    expect(shouldSaveQuery(queryKeys.projects(), false)).toBe(false)
  })

  it("doesn't save categories, notes or anything else", () => {
    expect(shouldSaveQuery(queryKeys.categories(), true)).toBe(false)
    expect(shouldSaveQuery(queryKeys.notes('p1'), true)).toBe(false)
    expect(shouldSaveQuery(['fabrics', 'x'], true)).toBe(false)
    expect(shouldSaveQuery(['projects', 3], true)).toBe(false)
    expect(shouldSaveQuery(['session'], true)).toBe(false)
  })
})

describe('offlineBuster', () => {
  it('differs by version and by person', () => {
    expect(offlineBuster('1.0.0', 'a')).toBe('1.0.0:a')
    expect(offlineBuster('1.0.0', 'a')).not.toBe(offlineBuster('1.0.1', 'a'))
    expect(offlineBuster('1.0.0', 'a')).not.toBe(offlineBuster('1.0.0', 'b'))
  })
  it('has an empty owner when nobody is signed in', () => expect(offlineBuster('1.0.0', null)).toBe('1.0.0:'))
})

describe('the saved copy settings', () => {
  it('keeps the copy 30 days, and the cache at least as long', () => {
    expect(OFFLINE_MAX_AGE).toBe(30 * 24 * 60 * 60 * 1000)
    expect(persistOptions.maxAge).toBe(OFFLINE_MAX_AGE)
    expect(queryClient.getDefaultOptions().queries?.gcTime).toBeGreaterThanOrEqual(OFFLINE_MAX_AGE)
  })

  it('never holds a change back to send later', () => {
    expect(queryClient.getDefaultOptions().mutations?.networkMode).toBe('always')
  })
})

describe('setOfflineOwner', () => {
  it('keeps the cache for the same person', () => {
    setOfflineOwner('a')
    queryClient.setQueryData(queryKeys.fabrics(), [{ id: 'f1' }])
    setOfflineOwner('a')
    expect(offlineOwner()).toBe('a')
    expect(queryClient.getQueryData(queryKeys.fabrics())).toEqual([{ id: 'f1' }])
  })

  it("forgets the last person's data when someone else signs in", () => {
    setOfflineOwner('a')
    queryClient.setQueryData(queryKeys.fabrics(), [{ id: 'f1' }])
    setOfflineOwner('b')
    expect(offlineOwner()).toBe('b')
    expect(queryClient.getQueryData(queryKeys.fabrics())).toBeUndefined()
  })

  it('forgetOfflineCopy empties the cache and the owner', () => {
    setOfflineOwner('a')
    queryClient.setQueryData(queryKeys.projects(), [])
    forgetOfflineCopy()
    expect(offlineOwner()).toBeNull()
    expect(queryClient.getQueryData(queryKeys.projects())).toBeUndefined()
  })
})
