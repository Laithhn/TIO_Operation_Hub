import { describe, expect, it } from 'vitest'
import { getInitials } from './getInitials'

describe('getInitials', () => {
  it('takes the first letter of up to the first two words, uppercased', () => {
    expect(getInitials('Ali Hassan')).toBe('AH')
  })

  it('truncates to two initials for a longer name', () => {
    expect(getInitials('Mary Jane Watson')).toBe('MJ')
  })

  it('returns a single initial for a one-word name', () => {
    expect(getInitials('Cher')).toBe('C')
  })

  it('returns undefined for undefined input', () => {
    expect(getInitials(undefined)).toBeUndefined()
  })
})
