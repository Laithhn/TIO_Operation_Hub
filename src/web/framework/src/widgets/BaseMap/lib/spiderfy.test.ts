import { describe, expect, it } from 'vitest'
import { projectX, projectY, worldSize } from './clusterPoints'
import { offsetPlace, spiderOffsets, spiderPlaces } from './spiderfy'

const distance = (offset: { x: number; y: number }) => Math.hypot(offset.x, offset.y)

describe('spiderOffsets', () => {
  it('lays up to 8 points on one circle, evenly spaced', () => {
    const offsets = spiderOffsets(3)
    const radius = (25 * (2 + 3)) / (2 * Math.PI)

    expect(offsets).toHaveLength(3)
    for (const offset of offsets) expect(distance(offset)).toBeCloseTo(radius, 6)
    // markercluster's start angle: off the axes
    expect(Math.atan2(offsets[0]?.y ?? 0, offsets[0]?.x ?? 0)).toBeCloseTo(Math.PI / 6, 6)
  })

  it('lays 9 or more on a spiral that grows outward', () => {
    const offsets = spiderOffsets(12)
    const radii = offsets.map(distance)

    expect(offsets).toHaveLength(12)
    expect(radii[0]).toBeCloseTo(11, 6)
    radii.slice(1).forEach((radius, index) => expect(radius).toBeGreaterThan(radii[index] ?? 0))
  })
})

describe('offsetPlace', () => {
  const center = { latitude: 25.16, longitude: 55.45 }

  it('stays on the centre for no offset', () => {
    const place = offsetPlace(center, { x: 0, y: 0 }, 14)
    expect(place.latitude).toBeCloseTo(center.latitude, 9)
    expect(place.longitude).toBeCloseTo(center.longitude, 9)
  })

  it('lands that many screen pixels away at the zoom shown', () => {
    const zoom = 15
    const world = worldSize(zoom)
    const place = offsetPlace(center, { x: 30, y: -40 }, zoom)

    expect(projectX(place.longitude, world) - projectX(center.longitude, world)).toBeCloseTo(30, 6)
    expect(projectY(place.latitude, world) - projectY(center.latitude, world)).toBeCloseTo(-40, 6)
  })

  it('places each point of a spider around the centre', () => {
    const places = spiderPlaces(center, 4, 14)
    expect(places).toHaveLength(4)
    expect(new Set(places.map((place) => place.longitude.toFixed(8))).size).toBe(4)
  })
})
