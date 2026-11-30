import { describe, expect, it } from 'vitest'
import { DEFAULT_AFTER_SIGN_IN, safeNext, signInPathFor } from './safeNext'

describe('safeNext', () => {
  it.each([
    ['/stash', '/stash'],
    ['/projects/abc?view=finished', '/projects/abc?view=finished'],
    ['/stash?q=blue#top', '/stash?q=blue#top'],
    ['/shopping', '/shopping'],
  ])('keeps the same-site path %s', (input, expected) => {
    expect(safeNext(input)).toBe(expected)
  })

  it.each([
    [null],
    [undefined],
    [''],
    ['stash'],
    ['https://evil.com'],
    ['//evil.com'],
    ['//evil.com/stash'],
    ['/\\evil.com'],
    ['\\\\evil.com'],
    ['javascript:alert(1)'],
    ['/\t/evil.com'],
    ['/\n/evil.com'],
    ['/signin'],
    ['/signup?next=/stash'],
    ['/' + 'a'.repeat(2001)],
  ])('falls back to /stash for %j', (input) => {
    expect(safeNext(input)).toBe(DEFAULT_AFTER_SIGN_IN)
  })
})

describe('signInPathFor', () => {
  it('encodes the path to come back to', () => {
    expect(signInPathFor('/stash')).toBe('/signin?next=%2Fstash')
    expect(signInPathFor('/projects?view=finished')).toBe('/signin?next=%2Fprojects%3Fview%3Dfinished')
  })

  it('round-trips through safeNext', () => {
    const next = new URL(signInPathFor('/stash/new?x=1'), 'http://localhost').searchParams.get('next')
    expect(safeNext(next)).toBe('/stash/new?x=1')
  })
})
