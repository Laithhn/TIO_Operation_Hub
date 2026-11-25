import { describe, expect, it } from 'vitest'
import { fitAreas } from './fitAreas'

describe('fitAreas', () => {
  it('shows every page when both sides fit', () => {
    expect(fitAreas([100, 100, 100, 100], 80, 200)).toBe(4)
  })

  it('moves the last pages into "More" when a side overflows', () => {
    // all 4: [100, 120] after the logo is 220 > 200; 3 + More: [100, 100] | [100, More 80]
    expect(fitAreas([100, 100, 100, 120], 80, 200)).toBe(3)
  })

  it('counts the "More" button on the side after the logo', () => {
    // 3 pages + More: [150, 150] before (300 > 250), so 2 pages: [150] before, [150, 60] after
    expect(fitAreas([150, 150, 150, 150, 150], 60, 250)).toBe(2)
  })

  it('shows only "More" when not even one page fits beside it', () => {
    expect(fitAreas([300, 300], 60, 100)).toBe(0)
  })

  it('handles an empty menu', () => {
    expect(fitAreas([], 60, 100)).toBe(0)
  })
})
