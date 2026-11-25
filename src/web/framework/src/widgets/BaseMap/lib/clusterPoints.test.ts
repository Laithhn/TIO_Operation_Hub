import { describe, expect, it } from 'vitest'
import type { MapViewport } from '@/shared/ui'
import { CLUSTER_MAX_ZOOM, clusterExpansionZoom, clusterPoints, isPlottable } from './clusterPoints'

// Abu Dhabi, wide enough to hold every fixture below at any zoom used here.
const BOUNDS = { west: 54.0, south: 24.0, east: 55.0, north: 25.0 }
const viewport = (zoom: number): MapViewport => ({ zoom, bounds: BOUNDS })

/** ~11m apart - points on the same stretch of street. Never split by the grid at any usable zoom,
 * which is exactly what CLUSTER_MAX_ZOOM exists to rescue. */
const NEIGHBOURS = [
  { latitude: 24.45, longitude: 54.37 },
  { latitude: 24.4501, longitude: 54.3701 },
  { latitude: 24.4502, longitude: 54.3702 },
]

/** ~1km apart - separate streets, so the grid genuinely splits them partway up the zoom range. */
const SPREAD = [
  { latitude: 24.45, longitude: 54.37 },
  { latitude: 24.46, longitude: 54.38 },
]

describe('isPlottable', () => {
  it('rejects the (0, 0) sentinel a partial GPS write leaves behind', () => {
    expect(isPlottable({ latitude: 0, longitude: 0 })).toBe(false)
  })

  it('accepts a real coordinate that happens to have one zero component', () => {
    expect(isPlottable({ latitude: 0, longitude: 54.37 })).toBe(true)
    expect(isPlottable({ latitude: 24.45, longitude: 0 })).toBe(true)
  })

  it('rejects non-finite and out-of-range coordinates', () => {
    expect(isPlottable({ latitude: Number.NaN, longitude: 54.37 })).toBe(false)
    expect(isPlottable({ latitude: 24.45, longitude: Number.POSITIVE_INFINITY })).toBe(false)
    expect(isPlottable({ latitude: 91, longitude: 54.37 })).toBe(false)
    expect(isPlottable({ latitude: 24.45, longitude: 181 })).toBe(false)
  })

  it('accepts an ordinary coordinate', () => {
    expect(isPlottable({ latitude: 24.45, longitude: 54.37 })).toBe(true)
  })
})

describe('clusterPoints', () => {
  it('collapses nearby points into one cluster when zoomed out', () => {
    const result = clusterPoints(NEIGHBOURS, viewport(9))

    expect(result).toHaveLength(1)
    expect(result[0].points).toHaveLength(3)
    expect(result[0].key).toMatch(/^cluster-/)
  })

  it('positions a cluster at the centroid of its members', () => {
    const [cluster] = clusterPoints(NEIGHBOURS, viewport(9))

    const expectedLat = (24.45 + 24.4501 + 24.4502) / 3
    const expectedLng = (54.37 + 54.3701 + 54.3702) / 3
    expect(cluster.latitude).toBeCloseTo(expectedLat, 6)
    expect(cluster.longitude).toBeCloseTo(expectedLng, 6)
  })

  it('separates points into individual markers once the grid splits them', () => {
    const result = clusterPoints(SPREAD, viewport(15))

    expect(result).toHaveLength(2)
    for (const entry of result) {
      expect(entry.points).toHaveLength(1)
      expect(entry.key).toMatch(/^point-/)
    }
  })

  // Otherwise two points a few metres apart would stay merged even at maximum zoom, leaving no way
  // to reach either individual pin - and therefore no way to open its popup.
  it('stops clustering entirely above the max cluster zoom, however close the points are', () => {
    expect(clusterPoints(NEIGHBOURS, viewport(CLUSTER_MAX_ZOOM))).toHaveLength(1)

    const unclustered = clusterPoints(NEIGHBOURS, viewport(CLUSTER_MAX_ZOOM + 1))

    expect(unclustered).toHaveLength(3)
    for (const entry of unclustered) {
      expect(entry.points).toHaveLength(1)
    }
    expect(new Set(unclustered.map((entry) => entry.key)).size).toBe(3)
  })

  it('keeps a lone point at its exact coordinates rather than a rounded cell centre', () => {
    const [single] = clusterPoints([{ latitude: 24.4712, longitude: 54.3712 }], viewport(9))

    expect(single.latitude).toBe(24.4712)
    expect(single.longitude).toBe(54.3712)
  })

  it('drops unplottable points instead of clustering them at null island', () => {
    const result = clusterPoints(
      [
        { latitude: 24.45, longitude: 54.37 },
        { latitude: 0, longitude: 0 },
      ],
      viewport(9),
    )

    expect(result).toHaveLength(1)
    expect(result[0].points[0].latitude).toBe(24.45)
  })

  it('excludes points well outside the viewport', () => {
    // Far outside BOUNDS - viewport culling is what keeps a large dataset from rendering in full
    // once the user zooms into one street.
    const result = clusterPoints(
      [
        { latitude: 24.45, longitude: 54.37 },
        { latitude: 24.2, longitude: 55.7 },
      ],
      viewport(12),
    )

    expect(result).toHaveLength(1)
    expect(result[0].points[0].longitude).toBe(54.37)
  })

  it('returns a stable key for the same point across a pan at the same zoom', () => {
    const panned: MapViewport = {
      zoom: 12,
      bounds: { west: 54.1, south: 24.1, east: 55.1, north: 25.1 },
    }
    const [before] = clusterPoints(NEIGHBOURS, viewport(12))
    const [after] = clusterPoints(NEIGHBOURS, panned)

    expect(after.key).toBe(before.key)
  })

  it('returns nothing for an empty input', () => {
    expect(clusterPoints([], viewport(9))).toEqual([])
  })
})

describe('clusterExpansionZoom', () => {
  it('returns the first zoom at which the cluster actually splits', () => {
    const zoom = clusterExpansionZoom(SPREAD, 9, 18)

    expect(zoom).toBeGreaterThan(9)
    expect(clusterPoints(SPREAD, viewport(zoom)).length).toBeGreaterThan(1)
    // And one step earlier it was still a single bubble - i.e. this is the *first* such zoom,
    // not just any zoom that happens to work.
    expect(clusterPoints(SPREAD, viewport(zoom - 1))).toHaveLength(1)
  })

  it('falls back to the maximum zoom for points the grid never separates', () => {
    const coincident = [
      { latitude: 24.45, longitude: 54.37 },
      { latitude: 24.45, longitude: 54.37 },
    ]

    expect(clusterExpansionZoom(coincident, 9, 18)).toBe(18)
    // ...and that fallback is above CLUSTER_MAX_ZOOM, so flying there really does reveal the
    // individual pins rather than landing on the same bubble again.
    expect(clusterPoints(coincident, viewport(18))).toHaveLength(2)
  })
})
