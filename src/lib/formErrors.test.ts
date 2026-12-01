import { describe, expect, it } from 'vitest'
import { errorsFromApi, errorsFromIssues, firstBadField } from './formErrors'

describe('errorsFromIssues', () => {
  it('keeps the first message for each field', () => {
    expect(
      errorsFromIssues([
        { path: ['qty'], message: 'First' },
        { path: ['qty'], message: 'Second' },
        { path: ['name'], message: 'Name' },
      ]),
    ).toEqual({ qty: 'First', name: 'Name' })
  })

  it('files a list item under its list', () => {
    expect(errorsFromIssues([{ path: ['categoryNames', 2], message: 'Too long' }])).toEqual({ categoryNames: 'Too long' })
  })

  it('ignores issues with no field', () => {
    expect(errorsFromIssues([{ path: [], message: 'Whole form' }])).toEqual({})
  })
})

describe('errorsFromApi', () => {
  it('keeps the first message per field', () => {
    expect(errorsFromApi({ name: ['Taken', 'Other'], qty: [] })).toEqual({ name: 'Taken' })
  })

  it('handles no field errors', () => {
    expect(errorsFromApi(undefined)).toEqual({})
  })
})

describe('firstBadField', () => {
  it('follows the page order, not the order of the errors', () => {
    expect(firstBadField(['kind', 'precutType', 'qty', 'name'], { name: 'x', qty: 'y' })).toBe('qty')
  })

  it('is undefined when nothing is wrong', () => {
    expect(firstBadField(['qty'], {})).toBeUndefined()
  })
})
