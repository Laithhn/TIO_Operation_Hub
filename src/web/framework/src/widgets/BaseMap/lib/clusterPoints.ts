import type { MapViewport } from '@/shared/ui'

/** The minimum a point must carry to be clustered - consumers pass their own richer objects, and
 * get them back untouched in `points`, so no id/accessor plumbing is needed here. */
export interface ClusterablePoint {
  latitude: number
  longitude: number
}

export interface PointCluster<T extends ClusterablePoint> {
  /** Derived from the grid cell rather than from array order, so it stays stable while the user
   * pans at a fixed zoom and React keeps the same DOM node for a given bubble. A lone point owns
   * its cell outright (that is what makes it lone), so these never collide. */
  key: string
  /** Centroid of `points` - for a single point, that point's own coordinates. */
  latitude: number
  longitude: number
  /** Always at least one. Length 1 means "not actually clustered". */
  points: T[]
}

/**
 * Grid clustering in Web Mercator pixel space: points are projected at the current zoom, bucketed
 * into fixed-size square cells, and each non-empty cell becomes one marker at its members'
 * centroid. O(n) per viewport change, no index to build, no dependency.
 *
 * Deliberately hand-rolled rather than using supercluster/leaflet.markercluster: `widgets/BaseMap`
 * feeds the same marker/viewport contract to both a Leaflet and a MapLibre renderer (see
 * BaseMap.tsx), and this clusterer serves both from one implementation, whereas
 * leaflet.markercluster/react-leaflet-cluster are Leaflet-only and couldn't cluster on the
 * MapLibre path at all. Clustering only ever runs on a settled moveend/zoomend, not per-frame, so
 * an O(n) pass over a few thousand points costs low single-digit milliseconds at that cadence; a
 * KD-tree buys nothing measurable in exchange. The known tradeoff of grid clustering is that two
 * points either side of a cell boundary stay separate even when they look adjacent; visually that
 * is a non-issue at reasonable densities, and it is why the cell is generously sized rather than
 * tight. Revisit if point volume grows an order of magnitude, or if cell-boundary grouping becomes
 * visibly wrong.
 */
const CLUSTER_CELL_PX = 68
const TILE_SIZE = 256
const MAX_MERCATOR_SIN = 0.9999

/**
 * Above this zoom nothing is clustered - every point in view gets its own marker.
 *
 * Without a ceiling, a grid cell still spans ~37m at zoom 18, so two points on the same stretch of
 * street would stay merged at maximum zoom and there would be no way to reach the individual pin
 * (and therefore no way to open its popup). Same reason supercluster has its own `maxZoom`.
 */
export const CLUSTER_MAX_ZOOM = 17

export function worldSize(zoom: number): number {
  return TILE_SIZE * 2 ** zoom
}

export function projectX(longitude: number, world: number): number {
  return ((longitude + 180) / 360) * world
}

export function projectY(latitude: number, world: number): number {
  const sin = Math.sin((latitude * Math.PI) / 180)
  const clamped = Math.min(Math.max(sin, -MAX_MERCATOR_SIN), MAX_MERCATOR_SIN)
  return (0.5 - Math.log((1 + clamped) / (1 - clamped)) / (4 * Math.PI)) * world
}

/** Which grid cell a point falls in at a given zoom, as a map key. */
function cellKey(point: { latitude: number; longitude: number }, world: number): string {
  const cellX = Math.floor(projectX(point.longitude, world) / CLUSTER_CELL_PX)
  const cellY = Math.floor(projectY(point.latitude, world) / CLUSTER_CELL_PX)
  return `${cellX}:${cellY}`
}

/** True for a coordinate that can actually be drawn. Rejects NaN/Infinity, out-of-range values,
 * and the (0, 0) sentinel a partial GPS write can leave behind. */
export function isPlottable(point: { latitude: number; longitude: number }): boolean {
  const { latitude, longitude } = point
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false
  if (latitude === 0 && longitude === 0) return false
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
}

export function clusterPoints<T extends ClusterablePoint>(
  points: readonly T[],
  viewport: MapViewport,
): PointCluster<T>[] {
  const zoom = Math.max(0, Math.round(viewport.zoom))
  const world = worldSize(zoom)
  // Pad the viewport by one cell so a cluster whose centroid sits just off-screen still forms
  // from the same members it would have on-screen - without this, panning makes edge clusters
  // visibly re-group.
  const padding = (CLUSTER_CELL_PX / world) * 360
  const { west, south, east, north } = viewport.bounds

  const inView = points.filter(
    (point) =>
      isPlottable(point) &&
      point.longitude >= west - padding &&
      point.longitude <= east + padding &&
      point.latitude >= south - padding &&
      point.latitude <= north + padding,
  )

  // Past the ceiling nothing groups - each point is its own marker, indexed for a stable key
  // since two coincident points would otherwise share a cell key.
  if (zoom > CLUSTER_MAX_ZOOM) {
    return inView.map((point, index) => ({
      key: `point-${cellKey(point, world)}-${index}`,
      latitude: point.latitude,
      longitude: point.longitude,
      points: [point],
    }))
  }

  const cells = new Map<string, { sumLat: number; sumLng: number; points: T[] }>()
  for (const point of inView) {
    const key = cellKey(point, world)
    const cell = cells.get(key)
    if (cell) {
      cell.sumLat += point.latitude
      cell.sumLng += point.longitude
      cell.points.push(point)
    } else {
      cells.set(key, { sumLat: point.latitude, sumLng: point.longitude, points: [point] })
    }
  }

  // A lone point keeps its exact coordinates, so it behaves exactly as it did before clustering
  // existed - only genuine groups become synthetic centroid markers.
  return Array.from(cells, ([key, cell]) => {
    const count = cell.points.length
    return count === 1
      ? {
          key: `point-${key}`,
          latitude: cell.points[0].latitude,
          longitude: cell.points[0].longitude,
          points: cell.points,
        }
      : {
          key: `cluster-${key}`,
          latitude: cell.sumLat / count,
          longitude: cell.sumLng / count,
          points: cell.points,
        }
  })
}

/**
 * The lowest zoom above `fromZoom` at which this cluster's points stop sharing a single cell -
 * i.e. how far to zoom in for a click on it to actually reveal something. Grid clustering has no
 * precomputed expansion level (supercluster's `getClusterExpansionZoom`), so this re-buckets the
 * members at successive zooms; member counts are small enough that the loop is trivial, and it
 * beats a fixed "+2 zoom" step that either overshoots or fails to split a dense cluster at all.
 *
 * Pass a `maxZoom` above CLUSTER_MAX_ZOOM so a cluster that never splits on the grid (points a few
 * metres apart) still resolves - at that zoom clustering is off entirely and the members appear
 * as individual pins regardless.
 */
export function clusterExpansionZoom(
  points: readonly ClusterablePoint[],
  fromZoom: number,
  maxZoom: number,
): number {
  const start = Math.max(0, Math.round(fromZoom))
  for (let zoom = start + 1; zoom <= maxZoom; zoom++) {
    const world = worldSize(zoom)
    const first = cellKey(points[0], world)
    if (points.some((point) => cellKey(point, world) !== first)) return zoom
  }
  // Coincident points (several points at one location) never split - go to max zoom so the click
  // still does something visible rather than silently no-oping.
  return maxZoom
}
