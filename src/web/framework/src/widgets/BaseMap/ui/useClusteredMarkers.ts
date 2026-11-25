import * as React from 'react'
import type { Map3DMarkerData, MapLineData, MapPoint, MapViewport } from '@/shared/ui'
import {
  CLUSTER_MAX_ZOOM,
  clusterExpansionZoom,
  clusterPoints,
  isPlottable,
} from '../lib/clusterPoints'
import { frameAt, planTransition, type ShownMarker } from '../lib/markerTransitions'
import { spiderPlaces } from '../lib/spiderfy'

/** How long markers take to glide and fade as clusters change (ms) - markercluster's pace. */
const TRANSITION_MS = 250
/** A spiderfied cluster stays as a faint centre the legs start from. */
const SPIDER_CENTRE_OPACITY = 0.35
/** Where a cluster's click flies to: far enough to split it, never past where clustering stops. */
const EXPANSION_MAX_ZOOM = CLUSTER_MAX_ZOOM + 1
/** The legs from a spiderfied cluster to its points. */
const LEG_COLOR = 'var(--muted-foreground)'
const LEG_WIDTH = 1.5

export interface ClusterOptions {
  /** A cluster's colour from its points - the worst status of its devices, say. Defaults to its
   * first point's. */
  clusterColor?: (points: readonly Map3DMarkerData[]) => string
  /** A cluster's accessible name from its size ("76 devices - zoom in"). Defaults to the count. */
  clusterLabel?: (count: number) => string
}

interface Group {
  key: string
  latitude: number
  longitude: number
  points: Map3DMarkerData[]
}

interface Spider {
  key: string
  center: MapPoint
  zoom: number
}

/** Rounded so points on the same spot share a key, whatever float noise the data carries. */
const spotKey = (point: MapPoint) => `${point.latitude.toFixed(6)},${point.longitude.toFixed(6)}`

const sameSpot = (points: readonly MapPoint[]) =>
  points.every((point) => spotKey(point) === spotKey(points[0] ?? point))

/** The grid's clusters, with points that share one exact spot gathered into a stack too - past
 * the clustering zoom they would otherwise sit on top of each other, the lower ones unreachable. */
function groupPoints(points: readonly Map3DMarkerData[], viewport: MapViewport): Group[] {
  const groups: Group[] = []
  const stacks = new Map<string, Group>()
  for (const cluster of clusterPoints(points.filter(isPlottable), viewport)) {
    const [first] = cluster.points
    if (cluster.points.length > 1 || !first) {
      groups.push(cluster)
      continue
    }
    const key = `stack:${spotKey(first)}`
    const stack = stacks.get(key)
    if (stack) stack.points.push(first)
    else {
      const group = { key, latitude: first.latitude, longitude: first.longitude, points: [first] }
      stacks.set(key, group)
      groups.push(group)
    }
  }
  return groups
}

/** Whether nothing should move - the user asked the system for less motion. */
const prefersStillness = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** A key that changes only when what's drawn changes - not when a callback is re-created. */
const signatureOf = (items: readonly ShownMarker[]) =>
  items
    .map(
      ({ marker }) =>
        `${marker.id}@${marker.latitude.toFixed(6)},${marker.longitude.toFixed(6)}#${String(marker.count)}~${String(marker.opacity ?? 1)}`,
    )
    .join('|')

/**
 * BaseMap's own clustering of `points`, the same on both engines: nearby points merge into a
 * counted bubble, and the change glides (a split sends the points out from where the cluster
 * stood, a merge pulls them in - `markerTransitions`). A cluster's click zooms in until it splits;
 * one whose points share a spot - or that is already past the clustering zoom - spiderfies
 * instead: its points spread around it on legs (`spiderfy`) until the map is clicked, zoomed or
 * the cluster clicked again. Points keep their own click, colour and label.
 */
export function useClusteredMarkers({
  points,
  viewport,
  flyTo,
  clusterColor,
  clusterLabel,
}: ClusterOptions & {
  points: readonly Map3DMarkerData[] | undefined
  viewport: MapViewport | null
  flyTo: (latitude: number, longitude: number, zoom: number) => void
}): { markers: Map3DMarkerData[]; legs: MapLineData[]; collapse: () => void } {
  const [spider, setSpider] = React.useState<Spider | null>(null)
  const collapse = React.useCallback(() => setSpider(null), [])

  // A zoom closes a spider: its legs were laid out for the zoom it opened at.
  const zoom = viewport?.zoom
  if (spider && zoom !== undefined && Math.round(zoom) !== Math.round(spider.zoom)) {
    setSpider(null)
  }

  const target: ShownMarker[] = []
  if (points && viewport) {
    for (const group of groupPoints(points, viewport)) {
      const [first] = group.points
      if (group.points.length === 1 && first) {
        target.push({ marker: first, members: [first.id] })
        continue
      }
      const members = group.points.map((point) => point.id)
      const isOpen = spider?.key === group.key
      target.push({
        members,
        marker: {
          id: group.key,
          latitude: group.latitude,
          longitude: group.longitude,
          count: group.points.length,
          color: clusterColor?.(group.points) ?? first?.color ?? LEG_COLOR,
          label: clusterLabel?.(group.points.length) ?? String(group.points.length),
          opacity: isOpen ? SPIDER_CENTRE_OPACITY : undefined,
          onClick: () => {
            if (isOpen) return collapse()
            if (sameSpot(group.points) || viewport.zoom >= CLUSTER_MAX_ZOOM) {
              return setSpider({ key: group.key, center: group, zoom: viewport.zoom })
            }
            flyTo(
              group.latitude,
              group.longitude,
              clusterExpansionZoom(group.points, viewport.zoom, EXPANSION_MAX_ZOOM),
            )
          },
        },
      })
      if (isOpen) {
        spiderPlaces(group, group.points.length, viewport.zoom).forEach((place, index) => {
          const point = group.points[index]
          if (point) target.push({ marker: { ...point, ...place }, members: [point.id] })
        })
      }
    }
  }

  // The latest markers by id - a frame keeps the poses, the rest (clicks, labels) comes from here.
  const latest = new Map(target.map((item) => [item.marker.id, item.marker]))
  const signature = signatureOf(target)
  const targetRef = React.useRef(target)
  // Before the transition effect below reads it (layout effects run first).
  React.useLayoutEffect(() => {
    targetRef.current = target
  })
  const shownRef = React.useRef<ShownMarker[]>([])
  const [frame, setFrame] = React.useState<ShownMarker[]>([])

  React.useEffect(() => {
    const tweens = planTransition(shownRef.current, targetRef.current)
    // No glide when the user asked for less motion, or the page can't be seen anyway.
    const duration = prefersStillness() || document.hidden ? 0 : TRANSITION_MS
    if (duration === 0) {
      // Straight to the end - a hidden page gets no animation frames to wait for.
      shownRef.current = frameAt(tweens, 1)
      setFrame(shownRef.current)
      return
    }
    let handle = 0
    let start: number | null = null
    const tick = (now: number) => {
      start ??= now
      const progress = (now - start) / duration
      shownRef.current = frameAt(tweens, progress)
      setFrame(shownRef.current)
      if (progress < 1) handle = requestAnimationFrame(tick)
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
  }, [signature])

  const markers = frame.map(({ marker }) => ({
    ...(latest.get(marker.id) ?? marker),
    latitude: marker.latitude,
    longitude: marker.longitude,
    opacity: marker.opacity,
  }))

  const legs: MapLineData[] = []
  if (spider) {
    for (const { marker, members } of frame) {
      const [member] = members
      if (members.length !== 1 || member === undefined || marker.id !== member) continue
      if (!target.some((item) => item.marker.id === member && item.members.length === 1)) continue
      const inSpider = points?.find((point) => point.id === member)
      if (!inSpider || spotKey(inSpider) === spotKey(marker)) continue
      legs.push({
        id: `spider-leg-${member}`,
        color: LEG_COLOR,
        width: LEG_WIDTH,
        points: [spider.center, { latitude: marker.latitude, longitude: marker.longitude }],
      })
    }
  }

  return { markers, legs, collapse }
}
