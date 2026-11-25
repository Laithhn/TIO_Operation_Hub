import type { MapPoint } from '@/shared/ui'

/**
 * A shape the user draws and edits on the map - a zone's geofence. Plain data, like the markers:
 * BaseMap draws it with Terra Draw on whichever engine is active (see useMapDrawing).
 */
export interface MapDrawing {
  /** The shape's corners in order - it closes itself; `null` before one is drawn. */
  polygon: readonly MapPoint[] | null
  /**
   * - `draw`: clicks on the map place corners; a click on the first corner, or Enter, closes the
   *   shape, which replaces the one before it. A right-click takes back the last corner; Esc drops
   *   the shape being drawn.
   * - `edit`: the shape's corners can be dragged, a side's midpoint dragged out into a new corner,
   *   and a corner removed with a right-click.
   * - `view`: the shape is shown, nothing more.
   */
  mode: 'draw' | 'edit' | 'view'
  /** The shape once it's closed (draw) and after each change to it (edit). */
  onChange: (polygon: MapPoint[]) => void
  /** Its outline and fill: any CSS colour, or a `var()` token. Defaults to action/primary. */
  color?: string
}

/** A GeoJSON polygon ring is closed: its last position repeats the first. */
export function toRing(points: readonly MapPoint[]): [number, number][] {
  const ring = points.map((point): [number, number] => [point.longitude, point.latitude])
  const first = ring[0]
  return first ? [...ring, first] : ring
}

/** The shape's corners from a GeoJSON polygon's outer ring, without the repeated last one. */
export function fromRing(ring: readonly (readonly number[])[]): MapPoint[] {
  const open = ring.length > 1 ? ring.slice(0, -1) : ring
  return open.map(([longitude = 0, latitude = 0]) => ({ latitude, longitude }))
}

/**
 * Terra Draw takes its colours as `#rrggbb` only. A theme token resolves to whatever the theme
 * wrote (hex, rgb(), a named colour), so the browser normalises it: a canvas reports the colour it
 * was given as hex. Anything it can't read falls back to `fallback`.
 */
export function toHex(color: string, fallback: `#${string}` = '#2ff3e0'): `#${string}` {
  if (/^#[0-9a-f]{6}$/i.test(color)) return color as `#${string}`
  const context = document.createElement('canvas').getContext('2d')
  if (!context) return fallback
  context.fillStyle = fallback
  context.fillStyle = color
  const normalised = context.fillStyle
  return /^#[0-9a-f]{6}$/i.test(normalised) ? (normalised as `#${string}`) : fallback
}
