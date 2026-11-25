import { describe, expect, it, vi } from 'vitest'
import type { DrawTarget } from './terraDraw'

// Terra Draw and its adapters need a real map engine; these stand-ins record how they're built.
const { built } = vi.hoisted(() => ({ built: [] as { kind: string; config: unknown }[] }))
vi.mock('terra-draw', () => {
  const record = (kind: string) =>
    class {
      constructor(config: unknown) {
        built.push({ kind, config })
      }
    }
  return {
    TerraDraw: record('TerraDraw'),
    TerraDrawPolygonMode: record('PolygonMode'),
    TerraDrawSelectMode: record('SelectMode'),
    TerraDrawModeUndoRedo: record('ModeUndoRedo'),
  }
})
vi.mock('terra-draw-maplibre-gl-adapter', () => ({
  TerraDrawMapLibreGLAdapter: class {
    constructor(config: unknown) {
      built.push({ kind: 'MapLibreAdapter', config })
    }
  },
}))
vi.mock('terra-draw-leaflet-adapter', () => ({
  TerraDrawLeafletAdapter: class {
    constructor(config: unknown) {
      built.push({ kind: 'LeafletAdapter', config })
    }
  },
}))

const { createTerraDraw } = await import('./terraDraw')
const config = (kind: string) =>
  built.find((each) => each.kind === kind)?.config as Record<string, never>

describe('createTerraDraw', () => {
  it("draws on MapLibre's map with its adapter, a polygon and a select mode in one colour", async () => {
    built.length = 0
    const map = { id: 'maplibre' }
    await createTerraDraw({ engine: 'maplibre', map } as unknown as DrawTarget, '#123456')

    expect(config('MapLibreAdapter')).toEqual({ map })
    expect(config('PolygonMode')).toMatchObject({ styles: { outlineColor: '#123456' } })
    expect(config('SelectMode')).toMatchObject({
      allowManualDeselection: false,
      flags: { polygon: { feature: { coordinates: { midpoints: true, draggable: true } } } },
      styles: { selectedPolygonColor: '#123456' },
    })
    // the shape being drawn can take its last corner back
    expect(Object.keys(config('TerraDraw'))).toEqual(['adapter', 'undoRedo', 'modes'])
    expect(built.some((each) => each.kind === 'ModeUndoRedo')).toBe(true)
  })

  it("draws on Leaflet's map with its adapter, handing it the Leaflet library", async () => {
    built.length = 0
    const map = { id: 'leaflet' }
    await createTerraDraw({ engine: 'leaflet', map } as unknown as DrawTarget, '#123456')

    const leaflet = config('LeafletAdapter') as unknown as { map: unknown; lib: { map: unknown } }
    expect(leaflet.map).toBe(map)
    expect(typeof leaflet.lib.map).toBe('function')
  })
})
