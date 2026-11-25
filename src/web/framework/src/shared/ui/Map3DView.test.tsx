import * as React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import Map3DView from './Map3DView'

// react-map-gl/maplibre needs a real WebGL canvas, which jsdom doesn't provide - stub it wholesale
// the way widgets/BaseMap/ui/BaseMap.test.tsx stubs react-leaflet. `mapStub` MUST be one stable
// singleton (not a fresh object per render) - useMap()-style hooks that hand back a fresh object
// each time re-fire any effect depending on it every render, which is an infinite loop that hangs
// the worker rather than failing a test (documented in BaseMap.test.tsx).
const { mapStub, mapHandlers, capturedProps } = vi.hoisted(() => {
  const handlers: Record<string, Array<(e?: unknown) => void>> = {}
  const canvasContainer = document.createElement('div')
  const canvas = document.createElement('canvas')
  canvasContainer.append(canvas)
  document.body.append(canvasContainer)
  return {
    mapHandlers: handlers,
    capturedProps: { current: null as Record<string, unknown> | null },
    mapStub: {
      getBearing: vi.fn(() => 10),
      easeTo: vi.fn(),
      getZoom: vi.fn(() => 12.4),
      getBounds: vi.fn(() => ({
        getWest: () => 1,
        getSouth: () => 2,
        getEast: () => 3,
        getNorth: () => 4,
      })),
      on: vi.fn((event: string, cb: (e?: unknown) => void) => {
        ;(handlers[event] ??= []).push(cb)
      }),
      fitBounds: vi.fn(),
      // LineOverlay's needs: the canvas and its container, and a projection (x = lng, y = lat).
      getCanvas: vi.fn(() => canvas),
      getCanvasContainer: vi.fn(() => canvasContainer),
      project: vi.fn(([lng, lat]: [number, number]) => ({ x: lng * 10, y: lat * 10 })),
      off: vi.fn((event: string, cb: (e?: unknown) => void) => {
        handlers[event] = (handlers[event] ?? []).filter((h) => h !== cb)
      }),
    },
  }
})

function fireMapEvent(event: string, arg?: unknown) {
  ;(mapHandlers[event] ?? []).forEach((cb) => cb(arg))
}

// The dark-tile protocol registers with the real maplibre-gl, which jsdom can't load - it has its
// own test (darkTileProtocol.test.ts).
vi.mock('./darkTileProtocol', () => ({ registerDarkTileProtocol: vi.fn() }))

vi.mock('react-map-gl/maplibre', () => ({
  default: React.forwardRef(function MockMapGl(
    props: Record<string, unknown> & { children?: React.ReactNode },
    ref: React.Ref<{ getMap: () => typeof mapStub }>,
  ) {
    React.useImperativeHandle(ref, () => ({ getMap: () => mapStub }))
    capturedProps.current = props
    return <div data-testid="maplibre-map">{props.children}</div>
  }),
  Marker: ({
    children,
    onClick,
    style,
  }: {
    children?: React.ReactNode
    onClick?: (event: { originalEvent: MouseEvent }) => void
    style?: { cursor?: string; opacity?: number }
  }) => (
    // react-map-gl hands its marker click the DOM event as originalEvent
    <button
      type="button"
      data-testid="marker"
      data-cursor={style?.cursor}
      data-opacity={style?.opacity}
      onClick={(event) => onClick?.({ originalEvent: event.nativeEvent })}
    >
      {children}
    </button>
  ),
  NavigationControl: () => <div data-testid="navigation-control" />,
  useMap: () => ({ current: { getMap: () => mapStub } }),
  Popup: ({ children, onClose }: { children?: React.ReactNode; onClose?: () => void }) => (
    <div data-testid="popup">
      <button type="button" onClick={onClose}>
        close
      </button>
      {children}
    </div>
  ),
}))

const baseProps = {
  longitude: 55.3,
  latitude: 25.2,
  zoom: 12,
  mapStyle: 'https://style.example.test/style.json',
}

/** The style is in - MapLibre's `styledata`, which comes before `load` (that also waits for tiles). */
function styleReady() {
  act(() => {
    ;(capturedProps.current?.onStyleData as ((event: unknown) => void) | undefined)?.({
      target: mapStub,
    })
  })
}

/** The map fully loaded: its style first, then the first tiles - the order the real map fires. */
function load() {
  styleReady()
  act(() => {
    ;(capturedProps.current?.onLoad as (() => void) | undefined)?.()
  })
}

afterEach(() => {
  vi.clearAllMocks()
  Object.keys(mapHandlers).forEach((key) => delete mapHandlers[key])
  capturedProps.current = null
  vi.useRealTimers()
})

describe('Map3DView', () => {
  it('shows the fallback until the map has loaded, then hides it', () => {
    render(<Map3DView {...baseProps} fallback={<div data-testid="fallback" />} />)
    expect(screen.getByTestId('fallback')).toBeInTheDocument()

    load()

    expect(screen.queryByTestId('fallback')).not.toBeInTheDocument()
  })

  it('forwards minZoom to the underlying map, and leaves it undefined when omitted', () => {
    const { rerender } = render(<Map3DView {...baseProps} minZoom={4} />)
    expect(capturedProps.current?.minZoom).toBe(4)

    rerender(<Map3DView {...baseProps} />)
    expect(capturedProps.current?.minZoom).toBeUndefined()
  })

  it('draws no attribution strip', () => {
    render(<Map3DView {...baseProps} />)
    expect(capturedProps.current?.attributionControl).toBe(false)
  })

  it('shows the navigation control by default and omits it when disabled', () => {
    const { rerender } = render(<Map3DView {...baseProps} />)
    expect(screen.getByTestId('navigation-control')).toBeInTheDocument()

    rerender(<Map3DView {...baseProps} showNavigationControl={false} />)
    expect(screen.queryByTestId('navigation-control')).not.toBeInTheDocument()
  })

  it('reports the viewport and hands the map instance to onMapReady on load', () => {
    const onMapReady = vi.fn()
    const onViewportChange = vi.fn()
    render(<Map3DView {...baseProps} onMapReady={onMapReady} onViewportChange={onViewportChange} />)

    load()

    expect(onMapReady).toHaveBeenCalledWith(mapStub)
    expect(onViewportChange).toHaveBeenCalledWith({
      zoom: 12.4,
      bounds: { west: 1, south: 2, east: 3, north: 4 },
    })
  })

  it('does not report a viewport when onViewportChange is not given', () => {
    render(<Map3DView {...baseProps} />)

    expect(() => load()).not.toThrow()
  })

  it('reports the viewport again on moveend', () => {
    const onViewportChange = vi.fn()
    render(<Map3DView {...baseProps} onViewportChange={onViewportChange} />)
    load()
    onViewportChange.mockClear()

    act(() => {
      ;(capturedProps.current?.onMoveEnd as (() => void) | undefined)?.()
    })

    expect(onViewportChange).toHaveBeenCalledTimes(1)
  })

  it('renders a plain dot marker without a click handler and a pointer cursor with one', () => {
    const onClick = vi.fn()
    render(
      <Map3DView
        {...baseProps}
        markers={[
          { id: 'a', longitude: 1, latitude: 2, color: 'red' },
          { id: 'b', longitude: 3, latitude: 4, color: 'blue', onClick },
        ]}
      />,
    )

    const markers = screen.getAllByTestId('marker')
    expect(markers[0]).toHaveAttribute('data-cursor', 'default')
    expect(markers[1]).toHaveAttribute('data-cursor', 'pointer')

    markers[1].click()
    expect(onClick).toHaveBeenCalled()
  })

  it('renders a cluster marker with its count', () => {
    render(
      <Map3DView
        {...baseProps}
        markers={[{ id: 'c', longitude: 1, latitude: 2, color: 'red', count: 7 }]}
      />,
    )

    expect(screen.getByTestId('marker')).toHaveTextContent('7')
  })

  it('renders an anchored popup when one is supplied, and omits it otherwise', () => {
    const { rerender } = render(<Map3DView {...baseProps} />)
    expect(screen.queryByTestId('popup')).not.toBeInTheDocument()

    const onClose = vi.fn()
    rerender(
      <Map3DView
        {...baseProps}
        popup={{ latitude: 1, longitude: 2, content: <span>Hi</span>, onClose }}
      />,
    )

    expect(screen.getByTestId('popup')).toHaveTextContent('Hi')
    screen.getByRole('button', { name: 'close' }).click()
    expect(onClose).toHaveBeenCalled()
  })

  describe('autoRotate', () => {
    it('does nothing until the map has loaded', () => {
      render(<Map3DView {...baseProps} autoRotate />)

      expect(mapStub.on).not.toHaveBeenCalled()
    })

    it('starts spinning once loaded, and pauses on user drag/pitch/rotate', () => {
      vi.useFakeTimers()
      render(<Map3DView {...baseProps} autoRotate />)
      load()

      expect(mapStub.on).toHaveBeenCalledWith('dragstart', expect.any(Function))
      expect(mapStub.on).toHaveBeenCalledWith('idle', expect.any(Function))

      act(() => {
        vi.advanceTimersByTime(1200)
      })
      expect(mapStub.easeTo).toHaveBeenCalledTimes(1)

      // A real user drag carries originalEvent - this must stop the spin.
      act(() => {
        fireMapEvent('dragstart', { originalEvent: {} })
      })
      mapStub.easeTo.mockClear()
      act(() => {
        vi.advanceTimersByTime(2400)
      })
      expect(mapStub.easeTo).not.toHaveBeenCalled()
    })

    it('ignores our own easeTo-triggered rotatestart (no originalEvent)', () => {
      vi.useFakeTimers()
      render(<Map3DView {...baseProps} autoRotate />)
      load()

      act(() => {
        fireMapEvent('rotatestart', {})
      })
      mapStub.easeTo.mockClear()
      act(() => {
        vi.advanceTimersByTime(1200)
      })
      // Still spinning - our own event didn't stop it.
      expect(mapStub.easeTo).toHaveBeenCalledTimes(1)
    })

    it('resumes spinning once the map goes idle again', () => {
      vi.useFakeTimers()
      render(<Map3DView {...baseProps} autoRotate />)
      load()

      act(() => {
        fireMapEvent('dragstart', { originalEvent: {} })
      })
      act(() => {
        fireMapEvent('idle')
      })
      mapStub.easeTo.mockClear()
      act(() => {
        vi.advanceTimersByTime(1200)
      })
      expect(mapStub.easeTo).toHaveBeenCalledTimes(1)
    })

    it('removes its listeners on unmount', () => {
      vi.useFakeTimers()
      const { unmount } = render(<Map3DView {...baseProps} autoRotate />)
      load()

      unmount()

      expect(mapStub.off).toHaveBeenCalledWith('dragstart', expect.any(Function))
      expect(mapStub.off).toHaveBeenCalledWith('idle', expect.any(Function))
    })
  })

  it("keeps a marker's click off the map, and fades a marker it's drawn faint", () => {
    const onClick = vi.fn()
    const onMapClick = vi.fn()
    // what MapLibre's own click listener would see - the event must stop before it
    const outside = vi.fn()
    document.addEventListener('click', outside)
    render(
      <Map3DView
        {...baseProps}
        onMapClick={onMapClick}
        markers={[
          { id: 'a', latitude: 1, longitude: 2, color: 'red', onClick },
          { id: 'b', latitude: 1, longitude: 2, color: 'red', opacity: 0.4 },
        ]}
      />,
    )

    const [clickable, faint] = screen.getAllByTestId('marker')
    clickable?.click()
    document.removeEventListener('click', outside)
    expect(onClick).toHaveBeenCalledOnce()
    expect(outside).not.toHaveBeenCalled()
    expect(faint).toHaveAttribute('data-opacity', '0.4')

    ;(capturedProps.current?.onClick as () => void)()
    expect(onMapClick).toHaveBeenCalledOnce()
  })

  it('draws a line as SVG over the canvas, under the markers, moving with the camera', () => {
    render(
      <Map3DView
        {...baseProps}
        lines={[
          {
            id: 'route',
            color: '#6f91c0',
            width: 4,
            points: [
              { latitude: 1, longitude: 2 },
              { latitude: 3, longitude: 4 },
            ],
          },
        ]}
      />,
    )

    // right after the canvas, so markers (appended later) stay on top
    const canvas = mapStub.getCanvas()
    const layer = canvas.nextElementSibling
    const line = layer?.querySelector('polyline')
    expect(line).toHaveAttribute('points', '20,10 40,30')
    expect(line).toHaveAttribute('stroke', '#6f91c0')
    expect(line).toHaveAttribute('stroke-width', '4')

    mapStub.project.mockImplementation(([lng, lat]: [number, number]) => ({ x: lng, y: lat }))
    act(() => fireMapEvent('move'))
    expect(line).toHaveAttribute('points', '2,1 4,3')
  })

  it('draws a line 3px wide when it gives no width', () => {
    render(
      <Map3DView
        {...baseProps}
        lines={[{ id: 'thin', color: 'red', points: [{ latitude: 1, longitude: 2 }] }]}
      />,
    )

    expect(mapStub.getCanvas().nextElementSibling?.querySelector('polyline')).toHaveAttribute(
      'stroke-width',
      '3',
    )
  })

  it('draws a polygon as SVG under the lines, filled and outlined in its colour', () => {
    mapStub.project.mockImplementation(([lng, lat]: [number, number]) => ({
      x: lng * 10,
      y: lat * 10,
    }))
    render(
      <Map3DView
        {...baseProps}
        polygons={[
          {
            id: 'zone',
            color: '#2e9a2e',
            points: [
              { latitude: 1, longitude: 2 },
              { latitude: 3, longitude: 4 },
              { latitude: 5, longitude: 6 },
            ],
          },
        ]}
      />,
    )

    const polygon = mapStub.getCanvas().nextElementSibling?.querySelector('polygon')
    expect(polygon).toHaveAttribute('points', '20,10 40,30 60,50')
    expect(polygon).toHaveAttribute('fill', '#2e9a2e')
    expect(polygon).toHaveAttribute('fill-opacity', '0.15')
    expect(polygon).toHaveAttribute('stroke-width', '2')
  })

  it('reports its first viewport with the map from the style event, before its ref is set', () => {
    const onViewportChange = vi.fn()
    render(<Map3DView {...baseProps} onViewportChange={onViewportChange} />)
    const otherMap = { ...mapStub, getZoom: () => 7 }

    act(() => {
      ;(capturedProps.current?.onStyleData as (event: unknown) => void)({ target: otherMap })
    })

    expect(onViewportChange).toHaveBeenCalledWith(expect.objectContaining({ zoom: 7 }))
  })

  it("puts Leaflet's dark filter class on the map for dark tiles only", () => {
    const { container, rerender } = render(<Map3DView {...baseProps} darkTiles />)
    expect(container.firstElementChild).toHaveClass('map-dark-canvas')

    rerender(<Map3DView {...baseProps} />)
    expect(container.firstElementChild).not.toHaveClass('map-dark-canvas')
  })

  it('is ready for the camera and the viewport once its style is in, before any tile', () => {
    const onMapReady = vi.fn()
    const onViewportChange = vi.fn()
    render(<Map3DView {...baseProps} onMapReady={onMapReady} onViewportChange={onViewportChange} />)

    styleReady()

    expect(onMapReady).toHaveBeenCalledWith(mapStub)
    expect(onViewportChange).toHaveBeenCalledOnce()
  })

  it('draws a labelled marker as a named disc with its text inside', () => {
    render(
      <Map3DView
        {...baseProps}
        markers={[
          { id: 's1', latitude: 1, longitude: 2, color: 'teal', text: '3', label: 'Stop 3' },
        ]}
      />,
    )

    expect(screen.getByRole('img', { name: 'Stop 3' })).toHaveTextContent('3')
  })

  it('draws a point with an icon as that icon, named for screen readers', () => {
    render(
      <Map3DView
        {...baseProps}
        markers={[
          {
            id: 'p1',
            latitude: 1,
            longitude: 2,
            color: 'red',
            icon: '/pole.svg',
            label: 'PS-1 · Error',
          },
        ]}
      />,
    )

    expect(screen.getByRole('img', { name: 'PS-1 · Error' })).toBeInTheDocument()
  })

  it('opens on its centre, then glides to the places once the style is in, and when they change', () => {
    const places = [
      { latitude: 1, longitude: 2 },
      { latitude: 3, longitude: 4 },
    ]
    const { rerender } = render(<Map3DView {...baseProps} fitTo={places} fitMaxZoom={14} />)
    // like Leaflet: the first view is the centre and zoom, the glide comes after
    expect(capturedProps.current?.initialViewState).toMatchObject({
      longitude: 55.3,
      latitude: 25.2,
      zoom: 12,
    })
    expect(mapStub.fitBounds).not.toHaveBeenCalled()

    styleReady()
    expect(mapStub.fitBounds).toHaveBeenCalledWith(
      [
        [2, 1],
        [4, 3],
      ],
      { padding: 32, maxZoom: 14, duration: 800 },
    )

    rerender(<Map3DView {...baseProps} fitTo={[...places]} fitMaxZoom={14} />)
    expect(mapStub.fitBounds).toHaveBeenCalledTimes(1)
    rerender(<Map3DView {...baseProps} fitTo={places.slice(0, 1)} fitMaxZoom={14} />)
    expect(mapStub.fitBounds).toHaveBeenCalledTimes(2)
  })

  it('fits with no zoom limit of its own when none is given - MapLibre keeps its own', () => {
    render(<Map3DView {...baseProps} fitTo={[{ latitude: 1, longitude: 2 }]} />)
    styleReady()
    expect(mapStub.fitBounds).toHaveBeenCalledWith(
      [
        [2, 1],
        [2, 1],
      ],
      { padding: 32, duration: 800 },
    )
  })
})
