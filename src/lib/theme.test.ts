import { describe, expect, it, vi } from 'vitest'
import { getThemeChoice, nextToggleChoice, parseThemeChoice, resolvesToDark, THEME_STORAGE_KEY } from './theme'

describe('parseThemeChoice', () => {
  it('keeps light and dark', () => {
    expect(parseThemeChoice('light')).toBe('light')
    expect(parseThemeChoice('dark')).toBe('dark')
  })

  it('treats anything else as automatic', () => {
    for (const value of ['auto', null, undefined, '', 'Dark', 'blue', 1, {}]) {
      expect(parseThemeChoice(value)).toBe('auto')
    }
  })
})

describe('getThemeChoice', () => {
  it('reads the stored choice', () => {
    vi.stubGlobal('localStorage', { getItem: (key: string) => (key === THEME_STORAGE_KEY ? 'dark' : null) })
    expect(getThemeChoice()).toBe('dark')
  })

  it('falls back to automatic when storage is blocked', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
    })
    expect(getThemeChoice()).toBe('auto')
  })
})

describe('resolvesToDark', () => {
  it('follows the phone on automatic', () => {
    expect(resolvesToDark('auto', true)).toBe(true)
    expect(resolvesToDark('auto', false)).toBe(false)
  })

  it('ignores the phone when a choice is pinned', () => {
    expect(resolvesToDark('light', true)).toBe(false)
    expect(resolvesToDark('dark', false)).toBe(true)
  })
})

describe('nextToggleChoice', () => {
  it('pins the opposite of the phone when on automatic', () => {
    expect(nextToggleChoice('auto', false)).toBe('dark')
    expect(nextToggleChoice('auto', true)).toBe('light')
  })

  it('goes back to automatic when the target matches the phone', () => {
    expect(nextToggleChoice('dark', false)).toBe('auto')
    expect(nextToggleChoice('light', true)).toBe('auto')
  })

  it('flips a pinned choice that already matches the phone', () => {
    expect(nextToggleChoice('dark', true)).toBe('light')
    expect(nextToggleChoice('light', false)).toBe('dark')
  })
})
