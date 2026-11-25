/**
 * Terra Draw for BaseMap's drawing, on whichever engine is active. Loaded with `import()` by
 * useMapDrawing only once a page starts drawing or editing, so Terra Draw and its adapters stay
 * out of every map page that never draws - the same reason Map3D is its own chunk.
 */
import type { Map as LeafletMapInstance } from 'leaflet'
import type { Map as MapLibreMap } from 'maplibre-gl'
import {
  TerraDraw,
  TerraDrawModeUndoRedo,
  TerraDrawPolygonMode,
  TerraDrawSelectMode,
} from 'terra-draw'

/** The engine's own map, as BaseMap got it from `onMapReady`. */
export type DrawTarget =
  { engine: 'maplibre'; map: MapLibreMap } | { engine: 'leaflet'; map: LeafletMapInstance }

/** The light outline under a handle - the map's ground in either theme reads it. */
const HANDLE_OUTLINE: `#${string}` = '#ffffff'

async function adapterFor(target: DrawTarget) {
  if (target.engine === 'maplibre') {
    const { TerraDrawMapLibreGLAdapter } = await import('terra-draw-maplibre-gl-adapter')
    return new TerraDrawMapLibreGLAdapter({ map: target.map })
  }
  const [{ TerraDrawLeafletAdapter }, leaflet] = await Promise.all([
    import('terra-draw-leaflet-adapter'),
    import('leaflet'),
  ])
  return new TerraDrawLeafletAdapter({ lib: leaflet.default, map: target.map })
}

/** A Terra Draw with two modes: `polygon` (place corners, close the shape) and `select` (drag
 * corners and midpoints, right-click a corner away), in one colour, with the drawn shape's corners
 * undoable. Not started yet. */
export async function createTerraDraw(target: DrawTarget, color: `#${string}`) {
  const adapter = await adapterFor(target)
  return new TerraDraw({
    adapter,
    // the shape being drawn keeps its corners' history, so `undo()` takes the last one back
    undoRedo: { modeLevel: new TerraDrawModeUndoRedo() },
    modes: [
      new TerraDrawPolygonMode({
        styles: {
          fillColor: color,
          fillOpacity: 0.15,
          outlineColor: color,
          outlineWidth: 2,
          closingPointColor: color,
          closingPointWidth: 5,
          closingPointOutlineColor: HANDLE_OUTLINE,
          closingPointOutlineWidth: 2,
        },
      }),
      new TerraDrawSelectMode({
        // the shape stays selected - its handles are how it's edited
        allowManualDeselection: false,
        flags: {
          polygon: {
            feature: {
              draggable: true,
              coordinates: { midpoints: true, draggable: true, deletable: true },
            },
          },
        },
        styles: {
          selectedPolygonColor: color,
          selectedPolygonFillOpacity: 0.15,
          selectedPolygonOutlineColor: color,
          selectedPolygonOutlineWidth: 2,
          selectionPointColor: HANDLE_OUTLINE,
          selectionPointOutlineColor: color,
          selectionPointOutlineWidth: 2,
          selectionPointWidth: 5,
          midPointColor: color,
          midPointOutlineColor: HANDLE_OUTLINE,
          midPointWidth: 3,
        },
      }),
    ],
  })
}
