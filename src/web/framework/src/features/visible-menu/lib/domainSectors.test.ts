import { describe, expect, it } from 'vitest'
import { HUB_NEEDLE_TIP, sectorBorderPath, sectorWedgePath } from './domainSectors'

interface Point {
  x: number
  y: number
}

/** The path's on-curve points in order (arc end points included, arc radii dropped). */
function points(path: string): Point[] {
  return path
    .replaceAll(/A \S+ \S+ 0 [01] [01] /g, 'A ')
    .split(/[MLAZ]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((pair) => {
      const [x, y] = pair.split(' ').map(Number)
      return { x, y }
    })
}

const radius = ({ x, y }: Point) => Math.hypot(x, y)

describe('sectorBorderPath', () => {
  it('is one closed piece reaching out to a needle tip at each edge', () => {
    const path = sectorBorderPath(-90, 40)
    expect(path.endsWith('Z')).toBe(true)
    const [, startTip, , , endTip] = points(path)
    expect(radius(startTip)).toBeCloseTo(HUB_NEEDLE_TIP, 0)
    expect(radius(endTip)).toBeCloseTo(HUB_NEEDLE_TIP, 0)
  })

  it('leaves a gap between neighbouring pieces, through the ring and between the needles', () => {
    // Two neighbours sharing the edge straight up (-90°): one centred left of it, one right.
    const left = points(sectorBorderPath(-110, 40))
    const right = points(sectorBorderPath(-70, 40))
    // left's end-edge corners (tip, ring inner) all lie left of x = 0, right's start-edge ones right of it
    expect(left[4].x).toBeLessThan(0)
    expect(left[5].x).toBeLessThan(0)
    expect(right[0].x).toBeGreaterThan(0)
    expect(right[1].x).toBeGreaterThan(0)
  })

  it('uses the large arc only for a piece wider than a half turn', () => {
    expect(sectorBorderPath(0, 120)).toMatch(/A \S+ \S+ 0 0 1/)
    expect(sectorBorderPath(0, 240)).toMatch(/A \S+ \S+ 0 1 1/)
  })
})

describe('a ring of n domains', () => {
  // The picker lays domain i at 360/n * i - 90 degrees, each piece 360/n wide.
  const pieces = (count: number) =>
    Array.from({ length: count }, (_, index) =>
      points(sectorBorderPath((360 / count) * index - 90, 360 / count)),
    )

  it.each([1, 2, 3, 9])(
    'closes into a full circle of %i pieces, only a hairline apart at each pair of needles',
    (count) => {
      const ring = pieces(count)
      ring.forEach((piece, index) => {
        const next = ring[(index + 1) % count]
        // this piece's end edge and the next one's start edge, where they cut through the ring
        const gap = Math.hypot(piece[5].x - next[0].x, piece[5].y - next[0].y)
        expect(gap).toBeGreaterThan(0)
        expect(gap).toBeLessThan(3)
      })
    },
  )
})

describe('sectorWedgePath', () => {
  it('stays inside its piece - between the inner sides of its needles', () => {
    const [startRing, startTip, endTip, endRing] = points(sectorWedgePath(-90, 40))
    const border = points(sectorBorderPath(-90, 40))
    // the wedge shares the needles' inner corners and tips, so it never crosses them
    expect(startRing).toEqual(border[2])
    expect(startTip).toEqual(border[1])
    expect(endRing).toEqual(border[3])
    expect(endTip).toEqual(border[4])
  })
})
