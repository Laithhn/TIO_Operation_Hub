import { describe, expect, it } from 'vitest'
import { computeRange, matchPreset } from './dateRangePresets'

// 2026-07-30 is a Thursday - fixed reference date so preset math is deterministic.
const TODAY = new Date(2026, 6, 30)

describe('computeRange', () => {
  it('returns undefined for allTime and custom - neither has a computed range', () => {
    expect(computeRange('allTime', TODAY)).toBeUndefined()
    expect(computeRange('custom', TODAY)).toBeUndefined()
  })

  it('computes "this week" starting on the most recent Sunday, ending today', () => {
    const range = computeRange('thisWeek', TODAY)
    expect(range?.from).toEqual(new Date(2026, 6, 26))
    expect(range?.to).toEqual(TODAY)
  })

  it('computes "last week" as the fully-elapsed Sunday-Saturday before this week', () => {
    const range = computeRange('lastWeek', TODAY)
    expect(range?.from).toEqual(new Date(2026, 6, 19))
    expect(range?.to).toEqual(new Date(2026, 6, 25))
  })

  it('computes inclusive N-day windows ending today for last7/last28/last30/last90', () => {
    expect(computeRange('last7', TODAY)).toEqual({ from: new Date(2026, 6, 24), to: TODAY })
    expect(computeRange('last28', TODAY)).toEqual({ from: new Date(2026, 6, 3), to: TODAY })
    expect(computeRange('last30', TODAY)).toEqual({ from: new Date(2026, 6, 1), to: TODAY })
    expect(computeRange('last90', TODAY)).toEqual({ from: new Date(2026, 4, 2), to: TODAY })
  })

  it('computes "this month"/"quarter to date"/"this year" ending today, not their period end', () => {
    expect(computeRange('thisMonth', TODAY)).toEqual({ from: new Date(2026, 6, 1), to: TODAY })
    expect(computeRange('quarterToDate', TODAY)).toEqual({ from: new Date(2026, 6, 1), to: TODAY })
    expect(computeRange('thisYear', TODAY)).toEqual({ from: new Date(2026, 0, 1), to: TODAY })
  })

  it('computes "last month" as a fully-elapsed month, spanning a year boundary correctly', () => {
    const januaryToday = new Date(2026, 0, 15)
    const range = computeRange('lastMonth', januaryToday)
    expect(range?.from).toEqual(new Date(2025, 11, 1))
    expect(range?.to).toEqual(new Date(2025, 11, 31))
  })
})

describe('matchPreset', () => {
  it('matches allTime when both ends are empty or the range is undefined', () => {
    expect(matchPreset(undefined, TODAY)).toBe('allTime')
    expect(matchPreset({ from: undefined }, TODAY)).toBe('allTime')
  })

  it('matches a preset whose computed range equals the given range', () => {
    expect(matchPreset(computeRange('last7', TODAY), TODAY)).toBe('last7')
    expect(matchPreset(computeRange('thisYear', TODAY), TODAY)).toBe('thisYear')
  })

  it('falls back to custom when the range matches no preset', () => {
    const range = { from: new Date(2020, 0, 1), to: new Date(2020, 0, 5) }
    expect(matchPreset(range, TODAY)).toBe('custom')
  })
})
