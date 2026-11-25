import type { Map3DMarkerData } from '@/shared/ui'

/*
 * How markers move when the clusters change - what makes a zoom read as smooth instead of a pop.
 * Leaflet.markercluster's behaviour on both engines: a cluster that splits sends its points out
 * from where it stood, points that merge glide into their new cluster, and anything that just
 * appears or goes fades. Pure: a plan from two marker sets, then a frame at any moment of it.
 */

/** A marker as BaseMap shows it, with the ids of the points it stands for (one for a point, none
 * for one already on its way out). */
export interface ShownMarker {
  marker: Map3DMarkerData
  members: readonly string[]
}

interface Pose {
  latitude: number
  longitude: number
  opacity: number
}

export interface MarkerTween {
  marker: Map3DMarkerData
  members: readonly string[]
  from: Pose
  to: Pose
}

/** The key a marker on its way out is drawn under, so it never shares one with what replaces it. */
const LEAVING = 'leaving:'

const poseOf = (marker: Map3DMarkerData, opacity = marker.opacity ?? 1): Pose => ({
  latitude: marker.latitude,
  longitude: marker.longitude,
  opacity,
})

const holdsAll = (container: readonly string[], members: readonly string[]) => {
  const ids = new Set(container)
  return members.every((id) => ids.has(id))
}

/** The tweens from what is shown to what comes next. */
export function planTransition(
  shown: readonly ShownMarker[],
  next: readonly ShownMarker[],
): MarkerTween[] {
  // Markers already on their way out finish where they were; they take no part in a new plan.
  const current = shown.filter((item) => item.members.length > 0)
  const byId = new Map(current.map((item) => [item.marker.id, item]))
  const nextIds = new Set(next.map((item) => item.marker.id))
  const tweens: MarkerTween[] = []

  for (const item of next) {
    const to = poseOf(item.marker)
    const same = byId.get(item.marker.id)
    if (same) {
      tweens.push({ ...item, from: poseOf(same.marker), to })
      continue
    }
    // A split: it starts where the cluster that held all its points stood.
    const parent = current.find(
      (other) =>
        other.members.length > item.members.length && holdsAll(other.members, item.members),
    )
    tweens.push({ ...item, from: { ...poseOf(parent?.marker ?? item.marker), opacity: 0 }, to })
  }

  for (const item of current) {
    if (nextIds.has(item.marker.id)) continue
    // A merge: it glides into the cluster that now holds all its points; otherwise it fades in place.
    const absorber = next.find(
      (other) =>
        other.members.length > item.members.length && holdsAll(other.members, item.members),
    )
    tweens.push({
      marker: { ...item.marker, id: `${LEAVING}${item.marker.id}`, onClick: undefined },
      members: [],
      from: poseOf(item.marker),
      to: { ...poseOf(absorber?.marker ?? item.marker), opacity: 0 },
    })
  }
  return tweens
}

/** Ease-out cubic: fast at first, settling gently. */
const easeOut = (progress: number) => 1 - (1 - progress) ** 3

const between = (from: number, to: number, progress: number) => from + (to - from) * progress

/** The markers at `progress` (0 to 1) through the plan - the finished set at 1, without the ones
 * that have gone. */
export function frameAt(tweens: readonly MarkerTween[], progress: number): ShownMarker[] {
  const eased = easeOut(Math.min(Math.max(progress, 0), 1))
  return tweens
    .filter((tween) => eased < 1 || tween.to.opacity > 0)
    .map((tween) => ({
      members: tween.members,
      marker: {
        ...tween.marker,
        latitude: between(tween.from.latitude, tween.to.latitude, eased),
        longitude: between(tween.from.longitude, tween.to.longitude, eased),
        opacity: between(tween.from.opacity, tween.to.opacity, eased),
      },
    }))
}
