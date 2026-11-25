import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import type { DrawTarget } from '../lib/terraDraw'
import { useMapDrawing } from './useMapDrawing'

// Terra Draw needs a real map engine; this stand-in records what the hook asks of it and lets a
// test fire its events.
const { draw, createTerraDraw } = vi.hoisted(() => {
  const listeners: Record<string, ((...args: unknown[]) => void)[]> = {}
  const draw = {
    features: [] as { id: string; geometry: { type: string; coordinates: number[][][] } }[],
    start: vi.fn(),
    stop: vi.fn(),
    setMode: vi.fn(),
    addFeatures: vi.fn((features: typeof draw.features) => {
      draw.features.push(...features)
    }),
    selectFeature: vi.fn(),
    canUndo: vi.fn(() => true),
    undo: vi.fn(),
    removeFeatures: vi.fn((ids: string[]) => {
      draw.features = draw.features.filter((feature) => !ids.includes(feature.id))
    }),
    getSnapshot: vi.fn(() => draw.features),
    on: vi.fn((event: string, callback: (...args: unknown[]) => void) => {
      ;(listeners[event] ??= []).push(callback)
    }),
    fire: (event: string, ...args: unknown[]) =>
      listeners[event]?.forEach((callback) => callback(...args)),
    reset: () => {
      draw.features = []
      for (const key of Object.keys(listeners)) delete listeners[key]
    },
  }
  return { draw, createTerraDraw: vi.fn(() => Promise.resolve(draw)) }
})
vi.mock('../lib/terraDraw', () => ({ createTerraDraw }))

const container = document.createElement('div')
const leaflet = {
  engine: 'leaflet',
  map: { getContainer: () => container },
} as unknown as DrawTarget
const square = [
  { latitude: 0, longitude: 0 },
  { latitude: 0, longitude: 1 },
  { latitude: 1, longitude: 1 },
]
const polygon = (id: string, ring: number[][]) => ({
  id,
  geometry: { type: 'Polygon', coordinates: [ring] },
})

afterEach(() => {
  draw.reset()
  vi.clearAllMocks()
})

describe('useMapDrawing', () => {
  it('does nothing in view mode, or before the map is there', () => {
    renderHook(() =>
      useMapDrawing({
        drawing: { polygon: square, mode: 'view', onChange: vi.fn() },
        target: leaflet,
        styleKey: 'dark',
      }),
    )
    renderHook(() =>
      useMapDrawing({
        drawing: { polygon: null, mode: 'draw', onChange: vi.fn() },
        target: null,
        styleKey: 'dark',
      }),
    )
    expect(createTerraDraw).not.toHaveBeenCalled()
  })

  it('draws in polygon mode, and hands back a closed shape - dropping the one before it', async () => {
    const onChange = vi.fn()
    const { unmount } = renderHook(() =>
      useMapDrawing({
        drawing: { polygon: null, mode: 'draw', onChange, color: '#123456' },
        target: leaflet,
        styleKey: 'dark',
      }),
    )
    await waitFor(() => expect(draw.setMode).toHaveBeenCalledWith('polygon'))
    expect(createTerraDraw).toHaveBeenCalledWith(leaflet, '#123456')
    expect(draw.start).toHaveBeenCalled()

    draw.features.push(
      polygon('old', [
        [5, 5],
        [6, 5],
        [6, 6],
        [5, 5],
      ]),
      polygon('new', [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
      ]),
    )
    draw.fire('finish', 'new')
    expect(draw.removeFeatures).toHaveBeenCalledWith(['old'])
    expect(onChange).toHaveBeenCalledWith(square)

    unmount()
    expect(draw.stop).toHaveBeenCalled()
  })

  it('edits the given shape in select mode, reporting each change', async () => {
    const onChange = vi.fn()
    renderHook(() =>
      useMapDrawing({
        drawing: { polygon: square, mode: 'edit', onChange },
        target: leaflet,
        styleKey: 'light',
      }),
    )
    await waitFor(() => expect(draw.setMode).toHaveBeenCalledWith('select'))
    const added = draw.addFeatures.mock.calls[0]?.[0][0]
    expect(added?.geometry.coordinates[0]).toHaveLength(4)
    expect(draw.selectFeature).toHaveBeenCalledWith(added?.id)

    draw.fire('change', [added?.id], 'update')
    expect(onChange).toHaveBeenCalledWith(square)
    draw.fire('change', [added?.id], 'styling')
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('waits for a MapLibre style to load before starting', async () => {
    const handlers: Record<string, () => void> = {}
    let loaded = false
    const map = {
      isStyleLoaded: () => loaded,
      on: (event: string, handler: () => void) => {
        handlers[event] = handler
      },
      off: vi.fn(),
      getContainer: () => container,
    }
    renderHook(() =>
      useMapDrawing({
        drawing: { polygon: null, mode: 'draw', onChange: vi.fn() },
        target: { engine: 'maplibre', map } as unknown as DrawTarget,
        styleKey: 'dark',
      }),
    )
    handlers.styledata?.()
    expect(createTerraDraw).not.toHaveBeenCalled()

    loaded = true
    handlers.styledata?.()
    await waitFor(() => expect(createTerraDraw).toHaveBeenCalled())
    expect(map.off).toHaveBeenCalledWith('idle', expect.any(Function))
  })

  it('starts on MapLibre once the map settles, even while its style still waits on tiles', async () => {
    const handlers: Record<string, () => void> = {}
    const map = {
      isStyleLoaded: () => false,
      on: (event: string, handler: () => void) => {
        handlers[event] = handler
      },
      off: vi.fn(),
      getContainer: () => container,
    }
    renderHook(() =>
      useMapDrawing({
        drawing: { polygon: null, mode: 'draw', onChange: vi.fn() },
        target: { engine: 'maplibre', map } as unknown as DrawTarget,
        styleKey: 'dark',
      }),
    )
    handlers.idle?.()
    handlers.idle?.()
    await waitFor(() => expect(createTerraDraw).toHaveBeenCalledTimes(1))
  })

  it('starts drawing instead when there is no shape to edit', async () => {
    renderHook(() =>
      useMapDrawing({
        drawing: { polygon: square.slice(0, 2), mode: 'edit', onChange: vi.fn() },
        target: leaflet,
        styleKey: 'dark',
      }),
    )
    await waitFor(() => expect(draw.setMode).toHaveBeenCalledWith('polygon'))
    expect(draw.addFeatures).not.toHaveBeenCalled()
  })

  it('reports a failure to load Terra Draw and leaves the map as it was', async () => {
    const reportError = vi.spyOn(console, 'error').mockImplementation(() => {})
    createTerraDraw.mockRejectedValueOnce(new Error('offline'))
    renderHook(() =>
      useMapDrawing({
        drawing: { polygon: null, mode: 'draw', onChange: vi.fn() },
        target: leaflet,
        styleKey: 'dark',
      }),
    )
    await waitFor(() =>
      expect(reportError).toHaveBeenCalledWith('[reportError]', expect.any(Error), {
        source: 'BaseMap drawing',
      }),
    )
    expect(draw.start).not.toHaveBeenCalled()
    reportError.mockRestore()
  })

  it('never starts a drawing that was left before Terra Draw loaded', async () => {
    const { unmount } = renderHook(() =>
      useMapDrawing({
        drawing: { polygon: null, mode: 'draw', onChange: vi.fn() },
        target: leaflet,
        styleKey: 'dark',
      }),
    )
    unmount()
    // let the dynamic import settle
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(createTerraDraw).not.toHaveBeenCalled()
    expect(draw.start).not.toHaveBeenCalled()
  })

  it('reports nothing when a change leaves no shape behind', async () => {
    const onChange = vi.fn()
    renderHook(() =>
      useMapDrawing({
        drawing: { polygon: null, mode: 'draw', onChange },
        target: leaflet,
        styleKey: 'dark',
      }),
    )
    await waitFor(() => expect(draw.setMode).toHaveBeenCalledWith('polygon'))
    draw.fire('finish', 'gone')
    expect(onChange).not.toHaveBeenCalled()
  })

  it("takes back the last corner on a right-click while drawing - not the browser's menu", async () => {
    const { unmount } = renderHook(() =>
      useMapDrawing({
        drawing: { polygon: null, mode: 'draw', onChange: vi.fn() },
        target: leaflet,
        styleKey: 'dark',
      }),
    )
    await waitFor(() => expect(draw.setMode).toHaveBeenCalledWith('polygon'))

    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    container.dispatchEvent(menu)
    expect(menu.defaultPrevented).toBe(true)
    expect(draw.undo).toHaveBeenCalledTimes(1)

    draw.canUndo.mockReturnValueOnce(false)
    container.dispatchEvent(new MouseEvent('contextmenu', { cancelable: true }))
    expect(draw.undo).toHaveBeenCalledTimes(1)

    unmount()
    container.dispatchEvent(new MouseEvent('contextmenu', { cancelable: true }))
    expect(draw.undo).toHaveBeenCalledTimes(1)
  })
})
