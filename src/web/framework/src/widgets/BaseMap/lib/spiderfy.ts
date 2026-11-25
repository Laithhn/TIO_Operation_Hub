import type { MapPoint } from '@/shared/ui'
import { projectX, projectY, worldSize } from './clusterPoints'

/*
 * Spiderfy: a cluster that can't split by zooming (its points share one spot - several devices on
 * one pole) spreads its points around itself instead, each on a leg back to the centre. The
 * layout and its constants are Leaflet.markercluster's, so it reads the way operators already
 * know: a circle for a few, a spiral for many.
 */

/** Below this many points a circle, from it a spiral (markercluster's `_circleSpiralSwitchover`). */
const CIRCLE_SPIRAL_SWITCHOVER = 9
/** Space between neighbours on the circle (px). */
const CIRCLE_FOOT_SEPARATION = 25
/** Where the circle's first point sits (radians from east) - off the axes, so it doesn't line up
 * with a road drawn straight across. */
const CIRCLE_START_ANGLE = Math.PI / 6
/** Space between neighbours along the spiral (px). */
const SPIRAL_FOOT_SEPARATION = 28
/** The spiral's first leg (px), and how fast the legs lengthen. */
const SPIRAL_LENGTH_START = 11
const SPIRAL_LENGTH_FACTOR = 5

interface Offset {
  x: number
  y: number
}

/** Each point's offset from the centre in screen pixels, in order. */
export function spiderOffsets(count: number): Offset[] {
  if (count < CIRCLE_SPIRAL_SWITCHOVER) {
    const legLength = (CIRCLE_FOOT_SEPARATION * (2 + count)) / (2 * Math.PI)
    const step = (2 * Math.PI) / count
    return Array.from({ length: count }, (_, index) => {
      const angle = CIRCLE_START_ANGLE + index * step
      return { x: legLength * Math.cos(angle), y: legLength * Math.sin(angle) }
    })
  }
  const offsets: Offset[] = []
  let legLength = SPIRAL_LENGTH_START
  let angle = 0
  for (let index = 0; index < count; index += 1) {
    angle += SPIRAL_FOOT_SEPARATION / legLength + index * 0.0005
    offsets.push({ x: legLength * Math.cos(angle), y: legLength * Math.sin(angle) })
    legLength += (2 * Math.PI * SPIRAL_LENGTH_FACTOR) / angle
  }
  return offsets
}

/** The place an offset in screen pixels away from `center` lands on, at the zoom (tile levels)
 * the map shows - Web Mercator, so the spread looks the same everywhere on the map. */
export function offsetPlace(center: MapPoint, offset: Offset, zoom: number): MapPoint {
  const world = worldSize(zoom)
  const x = projectX(center.longitude, world) + offset.x
  const y = projectY(center.latitude, world) + offset.y
  return {
    longitude: (x / world) * 360 - 180,
    latitude: (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / world))) * 180) / Math.PI,
  }
}

/** Where each of `count` points goes when the cluster at `center` spiderfies. */
export function spiderPlaces(center: MapPoint, count: number, zoom: number): MapPoint[] {
  return spiderOffsets(count).map((offset) => offsetPlace(center, offset, zoom))
}
