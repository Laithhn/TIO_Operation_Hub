import { describe, expect, it } from 'vitest'
import { toDateOnly } from './toDateOnly'

describe('toDateOnly', () => {
  it('formats a date as yyyy-MM-dd from its local calendar fields', () => {
    expect(toDateOnly(new Date(2026, 6, 2))).toBe('2026-07-02')
  })

  it('pads single-digit months and days', () => {
    expect(toDateOnly(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('uses local fields, not the UTC-shifting toISOString()', () => {
    // 11pm local on the 5th - a naive toISOString() call would roll this to the 6th once the
    // machine's own timezone is behind UTC, which is exactly what this helper exists to avoid.
    const lateNight = new Date(2026, 6, 5, 23, 0, 0)
    expect(toDateOnly(lateNight)).toBe('2026-07-05')
  })
})
