import { describe, expect, it } from 'vitest'
import type { Map3DMarkerData } from '@/shared/ui'
import { frameAt, planTransition, type ShownMarker } from './markerTransitions'

const marker = (
  id: string,
  latitude: number,
  longitude: number,
  count?: number,
): Map3DMarkerData => ({
  id,
  latitude,
  longitude,
  color: 'red',
  count,
  onClick: () => {},
})
const shown = (item: Map3DMarkerData, members: string[]): ShownMarker => ({ marker: item, members })

describe('planTransition', () => {
  it('sends the points of a splitting cluster out from where it stood, and fades it', () => {
    const cluster = shown(marker('cell-1', 10, 10, 2), ['a', 'b'])
    const tweens = planTransition(
      [cluster],
      [shown(marker('a', 11, 11), ['a']), shown(marker('b', 9, 9), ['b'])],
    )

    const pointA = tweens.find((tween) => tween.marker.id === 'a')
    expect(pointA?.from).toEqual({ latitude: 10, longitude: 10, opacity: 0 })
    expect(pointA?.to).toEqual({ latitude: 11, longitude: 11, opacity: 1 })
    const leaving = tweens.find((tween) => tween.marker.id === 'leaving:cell-1')
    expect(leaving?.to).toEqual({ latitude: 10, longitude: 10, opacity: 0 })
    expect(leaving?.marker.onClick).toBeUndefined()
  })

  it('pulls merging points into their new cluster as it fades in', () => {
    const tweens = planTransition(
      [shown(marker('a', 11, 11), ['a']), shown(marker('b', 9, 9), ['b'])],
      [shown(marker('cell-1', 10, 10, 2), ['a', 'b'])],
    )

    expect(tweens.find((tween) => tween.marker.id === 'cell-1')?.from.opacity).toBe(0)
    expect(tweens.find((tween) => tween.marker.id === 'leaving:a')?.to).toEqual({
      latitude: 10,
      longitude: 10,
      opacity: 0,
    })
  })

  it('moves a marker that stays, fades in a new one in place and drops ones already leaving', () => {
    const tweens = planTransition(
      [shown(marker('a', 1, 1), ['a']), shown(marker('leaving:x', 5, 5), [])],
      [shown(marker('a', 2, 2), ['a']), shown(marker('c', 3, 3), ['c'])],
    )

    expect(tweens.map((tween) => tween.marker.id)).toEqual(['a', 'c'])
    expect(tweens[0]?.from).toEqual({ latitude: 1, longitude: 1, opacity: 1 })
    expect(tweens[1]?.from).toEqual({ latitude: 3, longitude: 3, opacity: 0 })
  })
})

describe('frameAt', () => {
  const tweens = planTransition(
    [shown(marker('cell-1', 10, 10, 2), ['a', 'b'])],
    [shown(marker('a', 20, 20), ['a']), shown(marker('b', 0, 0), ['b'])],
  )

  it('starts where the plan starts and eases out - more than half way at half time', () => {
    const start = frameAt(tweens, 0).find((item) => item.marker.id === 'a')
    expect(start?.marker).toMatchObject({ latitude: 10, longitude: 10, opacity: 0 })
    const middle = frameAt(tweens, 0.5).find((item) => item.marker.id === 'a')
    expect(middle?.marker.latitude).toBeGreaterThan(15)
  })

  it('ends on the next set, without what left', () => {
    const end = frameAt(tweens, 1)
    expect(end.map((item) => item.marker.id)).toEqual(['a', 'b'])
    expect(end[0]?.marker).toMatchObject({ latitude: 20, longitude: 20, opacity: 1 })
  })
})
