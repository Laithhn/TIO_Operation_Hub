import { useEffect, useRef } from 'react'
import type { GeoJSONStoreFeatures } from 'terra-draw'
import { reportError } from '@/shared/lib'
import type { MapPoint } from '@/shared/ui'
import { fromRing, toHex, toRing, type MapDrawing } from '../lib/drawing'
import type { DrawTarget } from '../lib/terraDraw'

/** The Terra Draw mode each drawing mode runs. */
const TERRA_MODE = { draw: 'polygon', edit: 'select' } as const

/** Runs `start` once the map's style is in - Terra Draw adds its own layers to it, which MapLibre
 * refuses while a style (the first one, or a theme's new one) is still loading. */
function whenStyleReady(target: DrawTarget, start: () => void): () => void {
  if (target.engine === 'leaflet' || target.map.isStyleLoaded()) {
    start()
    return () => {}
  }
  const map = target.map
  let started = false
  const begin = () => {
    if (started) return
    started = true
    detach()
    start()
  }
  // isStyleLoaded() also waits on the tiles, and a vector map keeps loading them - so the style
  // event checks it, and `idle` (nothing left loading) starts it regardless.
  const onStyle = () => {
    if (map.isStyleLoaded()) begin()
  }
  const detach = () => {
    map.off('styledata', onStyle)
    map.off('idle', begin)
  }
  map.on('styledata', onStyle)
  map.on('idle', begin)
  return detach
}

/** The first polygon Terra Draw holds, as the shape's corners. */
function shapeOf(features: readonly GeoJSONStoreFeatures[]) {
  const polygon = features.find((feature) => feature.geometry.type === 'Polygon')
  const ring = polygon?.geometry.type === 'Polygon' ? polygon.geometry.coordinates[0] : undefined
  return ring ? fromRing(ring) : null
}

/**
 * Draws and edits BaseMap's `drawing` with Terra Draw on the engine's own map, while its mode is
 * `draw` or `edit` (`view` shows the shape as a plain polygon instead - see BaseMap). Terra Draw
 * starts when the map is ready and the style loaded, and starts over when the mode, the engine's
 * map or the style (a theme switch: `styleKey`) changes; the shape it starts from is the one
 * `drawing` held then - its own edits don't restart it. A failure to load or start goes to
 * `reportError` and leaves the map as it was.
 */
export function useMapDrawing({
  drawing,
  target,
  styleKey,
}: {
  drawing: MapDrawing | undefined
  target: DrawTarget | null
  styleKey: string
}) {
  const latest = useRef(drawing)
  useLatest(latest, drawing)
  const mode = drawing?.mode ?? 'view'
  const color = drawing?.color

  useEffect(() => {
    if (mode === 'view' || !target) return
    let stopped = false
    let stop = () => {}
    const stopWaiting = whenStyleReady(target, () => {
      void (async () => {
        try {
          const { createTerraDraw } = await import('../lib/terraDraw')
          if (stopped) return
          const draw = await createTerraDraw(target, toHex(color ?? readPrimary()))
          if (stopped) return
          draw.start()
          stop = () => draw.stop()
          const emit = () => {
            const shape = shapeOf(draw.getSnapshot())
            if (shape) latest.current?.onChange(shape)
          }
          const start = latest.current?.polygon
          if (mode === 'edit' && start && start.length >= 3) {
            const id = crypto.randomUUID()
            draw.addFeatures([shapeFeature(id, start)])
            draw.setMode(TERRA_MODE.edit)
            draw.selectFeature(id)
            draw.on('finish', emit)
            draw.on('change', (_ids, type) => {
              if (type === 'delete' || type === 'update') emit()
            })
            return
          }
          draw.setMode(TERRA_MODE.draw)
          // a right-click takes back the last corner placed - not the browser's menu
          const container = target.map.getContainer()
          const undoCorner = (event: MouseEvent) => {
            event.preventDefault()
            if (draw.canUndo()) draw.undo()
          }
          container.addEventListener('contextmenu', undoCorner)
          stop = () => {
            container.removeEventListener('contextmenu', undoCorner)
            draw.stop()
          }
          draw.on('finish', (id) => {
            // one shape at a time: a closed shape replaces the one before it
            const others = draw
              .getSnapshot()
              .flatMap((feature) =>
                feature.id === undefined || feature.id === id ? [] : [feature.id],
              )
            if (others.length > 0) draw.removeFeatures(others)
            emit()
          })
        } catch (error) {
          reportError(error, { source: 'BaseMap drawing' })
        }
      })()
    })
    return () => {
      stopped = true
      stopWaiting()
      stop()
    }
  }, [mode, target, styleKey, color])
}

/** Keeps a ref on the latest value without restarting the drawing when it changes. */
function useLatest<T>(ref: { current: T }, value: T) {
  useEffect(() => {
    ref.current = value
  })
}

/** The theme's action/primary, the shape's colour when the page names none. */
function readPrimary(): string {
  return (
    getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#2ff3e0'
  )
}

/** The shape as the GeoJSON feature Terra Draw's polygon mode keeps. */
function shapeFeature(id: string, points: readonly MapPoint[]) {
  return {
    id,
    type: 'Feature' as const,
    geometry: { type: 'Polygon' as const, coordinates: [toRing(points)] },
    properties: { mode: 'polygon' },
  }
}
