import * as React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/renderWithProviders'
import { OSM_RASTER_TILE_URL, env } from '@/shared/config'
import { VITIP_MAP_SOURCE, createMapboxLightStyle, rasterLayerId } from '@/shared/ui'
import { ThemeToggle } from '@/features/theme-toggle'
import { BaseMap, type BaseMapHandle, type BaseMapProps } from './BaseMap'

// Leaflet/MapLibre need a real browser canvas - the map mechanics themselves are covered by
// shared/ui and e2e. These stubs exist to assert WHICH engine BaseMap picks (MapLibre with a GPU,
// Leaflet without) and what it hands each one, which is exactly the logic this component owns.
const { getWebglSupported, maplibreMapStub, map3dProps } = vi.hoisted(() => ({
  getWebglSupported: vi.fn(() => true),
  maplibreMapStub: { flyTo: vi.fn(), fitBounds: vi.fn(), zoomIn: vi.fn(), zoomOut: vi.fn() },
  map3dProps: { current: null as Record<string, unknown> | null },
}))

vi.mock('@/shared/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/ui')>()),
  LeafletMap: ({
    children,
    tileUrl,
    dark,
    zoomControl,
  }: {
    children?: React.ReactNode
    tileUrl?: string
    dark?: boolean
    zoomControl?: boolean
  }) => (
    <div
      data-testid="map-leaflet"
      data-tile-url={tileUrl}
      data-dark={String(Boolean(dark))}
      data-zoom-control={String(zoomControl)}
    >
      {children}
    </div>
  ),
  // Actually invokes onMapReady/onViewportChange (unlike a bare stub) so BaseMap's own handshake
  // is covered; keeps its props for the assertions below.
  Map3D: (props: {
    onMapReady?: (map: typeof maplibreMapStub) => void
    onViewportChange?: (viewport: unknown) => void
  }) => {
    map3dProps.current = props
    React.useEffect(() => {
      props.onMapReady?.(maplibreMapStub)
      props.onViewportChange?.({ zoom: 1, bounds: { west: 0, south: 0, east: 0, north: 0 } })
      // Mount-once handshake, mirroring the real Map3DView's onLoad.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
    return <div data-testid="map-maplibre" />
  },
  createMapboxDarkStyle: vi.fn((token: string) => (token ? { mapbox: 'dark' } : null)),
  createMapboxLightStyle: vi.fn((token: string) => (token ? { mapbox: 'light' } : null)),
}))

vi.mock('@/shared/lib', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/lib')>()),
  isWebglSupported: () => getWebglSupported(),
}))

// LeafletViewportBridge / FitToPlaces call useMap()/useMapEvents(). It MUST be a single stable
// instance, exactly like the real useMap() - a fresh object per render re-fires the bridge's [map]
// effect on every render, an infinite loop that hangs the worker rather than failing a test.
const { leafletMapStub } = vi.hoisted(() => ({
  leafletMapStub: {
    getContainer: () => document.createElement('div'),
    getZoom: () => 9,
    flyTo: vi.fn(),
    fitBounds: vi.fn(),
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    getBounds: () => ({
      getWest: () => 0,
      getSouth: () => 0,
      getEast: () => 0,
      getNorth: () => 0,
    }),
  },
}))

// Inspectable stand-ins, so the Leaflet tests can assert which primitive BaseMap chose per
// marker / line and what colour it resolved for it.
vi.mock('react-leaflet', () => ({
  MapContainer: () => null,
  TileLayer: () => null,
  CircleMarker: ({ pathOptions }: { pathOptions?: { fillColor?: string; color?: string } }) => (
    <div
      data-testid="circle-marker"
      data-fill={pathOptions?.fillColor}
      data-stroke={pathOptions?.color}
    />
  ),
  Marker: ({ icon }: { icon?: { options?: { html?: HTMLElement } } }) => (
    <div
      data-testid="icon-marker"
      data-text={icon?.options?.html?.textContent}
      data-label={icon?.options?.html?.getAttribute('aria-label')}
    />
  ),
  Polygon: ({ pathOptions, positions }: { pathOptions?: { color?: string }; positions: [] }) => (
    <div data-testid="polygon" data-color={pathOptions?.color} data-points={positions.length} />
  ),
  Polyline: ({ pathOptions, positions }: { pathOptions?: { color?: string }; positions: [] }) => (
    <div data-testid="polyline" data-color={pathOptions?.color} data-points={positions.length} />
  ),
  Popup: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="map-popup">{children}</div>
  ),
  useMap: () => leafletMapStub,
  useMapEvents: () => null,
}))

// The lazily-loaded ArcGIS layer, as a stand-in that shows which service it draws.
vi.mock('./EsriDynamicLayer', () => ({
  default: ({ url }: { url: string }) => <div data-testid="esri-layer" data-url={url} />,
}))

// env is module state shared across tests - always restore it.
const envOverride = env as {
  mapBaseLayer: typeof env.mapBaseLayer
  mapTileUrl: string
  mapEsriDynamicUrl: string
  mapboxAccessToken: string
}
const original = {
  mapBaseLayer: env.mapBaseLayer,
  mapTileUrl: env.mapTileUrl,
  mapEsriDynamicUrl: env.mapEsriDynamicUrl,
  mapboxAccessToken: env.mapboxAccessToken,
}

afterEach(() => {
  envOverride.mapBaseLayer = original.mapBaseLayer
  envOverride.mapTileUrl = original.mapTileUrl
  envOverride.mapEsriDynamicUrl = original.mapEsriDynamicUrl
  envOverride.mapboxAccessToken = original.mapboxAccessToken
  getWebglSupported.mockReturnValue(true)
  map3dProps.current = null
})

const TILES = 'https://tiles.example.ae/{z}/{x}/{y}.png'
const ARCGIS_SERVICE = 'https://gis.example.ae/arcgis/rest/services/Base/MapServer'
const CENTER = { lat: 25.2, lng: 55.3 }

const renderMap = (props: Partial<BaseMapProps> = {}) =>
  renderWithProviders(<BaseMap center={CENTER} zoom={13} {...props} />)

/** The tile templates of the raster style BaseMap handed MapLibre, bottom to top. */
function maplibreTiles(): string[] {
  const style = map3dProps.current?.mapStyle as {
    sources: Record<string, { tiles: string[] }>
  }
  return [0, 1].flatMap((index) => style.sources[rasterLayerId(index)]?.tiles ?? [])
}

describe('BaseMap engine: MapLibre with a GPU, Leaflet without', () => {
  it('draws the tiles with MapLibre where the machine has a GPU', () => {
    envOverride.mapBaseLayer = 'osm'
    envOverride.mapTileUrl = TILES
    renderMap()

    expect(screen.getByTestId('map-maplibre')).toBeInTheDocument()
    expect(screen.queryByTestId('map-leaflet')).not.toBeInTheDocument()
    expect(maplibreTiles()).toEqual([TILES])
    // the flat map is seen from straight above, never pitched
    expect(map3dProps.current).toMatchObject({ pitch: 0, bearing: 0 })
    // the dark theme (the tests' default): Leaflet's filter on the canvas
    expect(map3dProps.current?.darkTiles).toBe(true)
  })

  it('falls back to the Leaflet map, on the same tiles, without a GPU', () => {
    envOverride.mapBaseLayer = 'osm'
    envOverride.mapTileUrl = TILES
    getWebglSupported.mockReturnValue(false)
    renderMap()

    expect(screen.getByTestId('map-leaflet')).toHaveAttribute('data-tile-url', TILES)
    expect(screen.queryByTestId('map-maplibre')).not.toBeInTheDocument()
    expect(screen.queryByTestId('esri-layer')).not.toBeInTheDocument()
  })

  it('draws an ArcGIS MapService from its export tiles on MapLibre', () => {
    envOverride.mapBaseLayer = 'osm'
    envOverride.mapTileUrl = ARCGIS_SERVICE
    renderMap()

    expect(maplibreTiles()).toEqual([
      expect.stringMatching(
        /^https:\/\/gis\.example\.ae\/.+\/MapServer\/export\?bbox=\{bbox-epsg-3857\}/,
      ),
    ])
  })

  it('draws an ArcGIS MapService as the whole Leaflet base, with no tile layer under it', async () => {
    envOverride.mapBaseLayer = 'osm'
    envOverride.mapTileUrl = ARCGIS_SERVICE
    getWebglSupported.mockReturnValue(false)
    renderMap()

    expect(screen.getByTestId('map-leaflet')).toHaveAttribute('data-tile-url', '')
    expect(await screen.findByTestId('esri-layer')).toHaveAttribute('data-url', ARCGIS_SERVICE)
  })

  it("lays the 'esri' base layer's service over the tiles on either engine", async () => {
    envOverride.mapBaseLayer = 'esri'
    envOverride.mapTileUrl = TILES
    envOverride.mapEsriDynamicUrl = ARCGIS_SERVICE
    const { unmount } = renderMap()
    expect(maplibreTiles()).toEqual([TILES, expect.stringContaining('/MapServer/export?')])
    unmount()

    getWebglSupported.mockReturnValue(false)
    renderMap()
    expect(await screen.findByTestId('esri-layer')).toHaveAttribute('data-url', ARCGIS_SERVICE)
  })

  it('draws Mapbox 3D buildings, pitched, for the mapbox base layer with a token', () => {
    envOverride.mapBaseLayer = 'mapbox'
    envOverride.mapboxAccessToken = 'test-token'
    renderMap({ pitch: 60 })

    expect(map3dProps.current).toMatchObject({ mapStyle: { mapbox: 'dark' }, pitch: 60, zoom: 13 })
  })

  it('draws the raster tiles for mapbox without a token, or with an ArcGIS base', () => {
    envOverride.mapBaseLayer = 'mapbox'
    envOverride.mapboxAccessToken = ''
    envOverride.mapTileUrl = TILES
    const { unmount } = renderMap()
    expect(maplibreTiles()).toEqual([TILES])
    unmount()

    envOverride.mapboxAccessToken = 'test-token'
    envOverride.mapTileUrl = ARCGIS_SERVICE
    renderMap()
    // an ArcGIS base is drawn as served, as on Leaflet
    expect(map3dProps.current?.darkTiles).toBe(false)
    expect(maplibreTiles()).toEqual([expect.stringMatching(/^https:.+\/MapServer\/export\?/)])
  })

  it('falls back to Leaflet for mapbox without a GPU', () => {
    envOverride.mapBaseLayer = 'mapbox'
    envOverride.mapboxAccessToken = 'test-token'
    getWebglSupported.mockReturnValue(false)
    renderMap()

    expect(screen.getByTestId('map-leaflet')).toBeInTheDocument()
  })

  it('uses the light Mapbox style once the theme is switched to light', async () => {
    envOverride.mapBaseLayer = 'mapbox'
    envOverride.mapboxAccessToken = 'test-token'
    const user = userEvent.setup()
    const lightStyleSpy = vi.mocked(createMapboxLightStyle)
    lightStyleSpy.mockClear()

    renderWithProviders(
      <>
        <ThemeToggle />
        <BaseMap center={CENTER} zoom={13} />
      </>,
    )
    // Default theme is dark - flip it once to reach the light-style branch.
    await user.click(screen.getByRole('button', { name: /toggle theme/i }))

    expect(lightStyleSpy).toHaveBeenCalledWith('test-token')
  })
})

describe('BaseMap dark theme: plain tiles darkened, an ArcGIS map as served', () => {
  const ARCGIS_TILES =
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'

  it('darkens plain tiles and leaves ArcGIS cached tiles as served, on MapLibre', () => {
    envOverride.mapBaseLayer = 'osm'
    envOverride.mapTileUrl = TILES
    const { unmount } = renderMap()
    expect(map3dProps.current?.darkTiles).toBe(true)
    unmount()

    envOverride.mapTileUrl = ARCGIS_TILES
    renderMap()
    expect(map3dProps.current?.darkTiles).toBe(false)
  })

  it('does the same on Leaflet', () => {
    envOverride.mapBaseLayer = 'osm'
    getWebglSupported.mockReturnValue(false)
    envOverride.mapTileUrl = TILES
    const { unmount } = renderMap()
    expect(screen.getByTestId('map-leaflet')).toHaveAttribute('data-dark', 'true')
    unmount()

    envOverride.mapTileUrl = ARCGIS_TILES
    renderMap()
    expect(screen.getByTestId('map-leaflet')).toHaveAttribute('data-dark', 'false')
  })
})

describe('BaseMap over OpenStreetMap vector data', () => {
  const VECTOR = 'https://tiles.example.ae/planet'

  it('draws the VITIP style on MapLibre, its own dark palette rather than the filter', () => {
    envOverride.mapBaseLayer = 'osm'
    envOverride.mapTileUrl = VECTOR
    renderMap()

    const style = map3dProps.current?.mapStyle as { sources: Record<string, { url?: string }> }
    expect(style.sources[VITIP_MAP_SOURCE]).toMatchObject({ type: 'vector', url: VECTOR })
    expect(map3dProps.current?.darkTiles).toBe(false)
  })

  it("shows OpenStreetMap's images on Leaflet, which can't draw vector data", () => {
    envOverride.mapBaseLayer = 'osm'
    envOverride.mapTileUrl = VECTOR
    getWebglSupported.mockReturnValue(false)
    renderMap()

    expect(screen.getByTestId('map-leaflet')).toHaveAttribute('data-tile-url', OSM_RASTER_TILE_URL)
  })
})

describe('BaseMap on MapLibre: the same zoom levels, lines and fitting', () => {
  beforeEach(() => {
    envOverride.mapBaseLayer = 'osm'
    envOverride.mapTileUrl = TILES
  })

  // MapLibre counts a 512px world, the tiles (and Leaflet) a 256px one: the same scale is one
  // level lower in MapLibre - BaseMap converts both ways so a page sees the tiles' levels.
  it("speaks the tiles' zoom levels: one lower in, one higher out", () => {
    const onViewportChange = vi.fn()
    renderMap({ fitTo: [{ latitude: 25, longitude: 55 }], fitMaxZoom: 15, onViewportChange })

    expect(map3dProps.current).toMatchObject({ zoom: 12, fitMaxZoom: 14 })
    expect(onViewportChange).toHaveBeenCalledWith({
      zoom: 2,
      bounds: { west: 0, south: 0, east: 0, north: 0 },
    })
  })

  it('resolves a line colour token before handing it to MapLibre', () => {
    document.documentElement.style.setProperty('--chart-series', '#6f91c0')
    try {
      renderMap({
        lines: [
          { id: 'route', color: 'var(--chart-series)', points: [{ latitude: 1, longitude: 2 }] },
        ],
      })

      expect(map3dProps.current?.lines).toEqual([
        { id: 'route', color: '#6f91c0', points: [{ latitude: 1, longitude: 2 }] },
      ])
    } finally {
      document.documentElement.style.removeProperty('--chart-series')
    }
  })

  it('forwards flyTo to the MapLibre map, a level lower', () => {
    function Probe() {
      const ref = React.useRef<BaseMapHandle>(null)
      return (
        <>
          <button type="button" onClick={() => ref.current?.flyTo(1, 2, 10)}>
            Fly
          </button>
          <BaseMap ref={ref} center={CENTER} zoom={13} />
        </>
      )
    }
    const { getByRole } = renderWithProviders(<Probe />)

    getByRole('button', { name: 'Fly' }).click()

    expect(maplibreMapStub.flyTo).toHaveBeenCalledWith({ center: [2, 1], zoom: 9 })
  })
})

describe('BaseMap on Leaflet (no GPU)', () => {
  beforeEach(() => {
    envOverride.mapBaseLayer = 'osm'
    getWebglSupported.mockReturnValue(false)
  })

  const renderMarkers = (markers: BaseMapProps['markers']) => renderMap({ markers })

  it('draws a circle for a point, a counted bubble for a cluster, a disc for a labelled marker', () => {
    renderMarkers([
      { id: 'a', latitude: 25.2, longitude: 55.3, color: 'red' },
      { id: 'cluster-1', latitude: 25.3, longitude: 55.4, color: 'blue', count: 42 },
      { id: 'stop-1', latitude: 25.4, longitude: 55.5, color: 'teal', text: '1', label: 'Stop 1' },
    ])

    expect(screen.getAllByTestId('circle-marker')).toHaveLength(1)
    const [cluster, stop] = screen.getAllByTestId('icon-marker')
    expect(cluster).toHaveAttribute('data-text', '42')
    expect(stop).toHaveAttribute('data-text', '1')
    expect(stop).toHaveAttribute('data-label', 'Stop 1')
  })

  it('draws a point with an icon as a divIcon holding that icon', () => {
    renderMarkers([
      { id: 'p1', latitude: 25.2, longitude: 55.3, color: 'red', icon: '/pole.svg', label: 'PS-1' },
    ])

    expect(screen.queryAllByTestId('circle-marker')).toHaveLength(0)
    expect(screen.getByTestId('icon-marker')).toHaveAttribute('data-label', 'PS-1')
  })

  // Regression: these were passed straight through as `var(--…)`, which Leaflet writes as an SVG
  // presentation attribute where no browser resolves it - so every pin fell back to the SVG
  // default instead of its status colour.
  it('resolves CSS custom properties to concrete colours before handing them to Leaflet', () => {
    document.documentElement.style.setProperty('--success', '#2e9e5b')
    try {
      renderMarkers([{ id: 'a', latitude: 25.2, longitude: 55.3, color: 'var(--success)' }])

      expect(screen.getByTestId('circle-marker')).toHaveAttribute('data-fill', '#2e9e5b')
    } finally {
      document.documentElement.style.removeProperty('--success')
    }
  })

  it('leaves an unresolvable custom property as-is, and a plain colour untouched', () => {
    renderMarkers([
      { id: 'a', latitude: 25.2, longitude: 55.3, color: 'var(--not-a-token)' },
      { id: 'b', latitude: 25.3, longitude: 55.4, color: '#123456' },
    ])

    const [unknown, plain] = screen.getAllByTestId('circle-marker')
    expect(unknown).toHaveAttribute('data-fill', 'var(--not-a-token)')
    expect(plain).toHaveAttribute('data-fill', '#123456')
  })

  it('draws a line through its places and fits the view to the given places', () => {
    leafletMapStub.fitBounds.mockClear()
    renderMap({
      lines: [
        {
          id: 'route',
          color: '#6f91c0',
          points: [
            { latitude: 1, longitude: 2 },
            { latitude: 3, longitude: 4 },
          ],
        },
      ],
      fitTo: [
        { latitude: 1, longitude: 2 },
        { latitude: 3, longitude: 4 },
      ],
      fitMaxZoom: 15,
    })

    expect(screen.getByTestId('polyline')).toHaveAttribute('data-color', '#6f91c0')
    expect(screen.getByTestId('polyline')).toHaveAttribute('data-points', '2')
    expect(leafletMapStub.fitBounds).toHaveBeenCalledWith(
      [
        [1, 2],
        [3, 4],
      ],
      { padding: [32, 32], maxZoom: 15 },
    )
  })

  it('renders an anchored popup when one is supplied', () => {
    renderMap({
      popup: {
        latitude: 25.2,
        longitude: 55.3,
        content: <span>Popup body</span>,
        onClose: () => {},
      },
    })

    expect(screen.getByTestId('map-popup')).toHaveTextContent('Popup body')
  })

  it('reports the viewport on mount, in Leaflet zoom levels', () => {
    const onViewportChange = vi.fn()
    renderMap({ onViewportChange })

    expect(onViewportChange).toHaveBeenCalledWith({
      zoom: 9,
      bounds: { west: 0, south: 0, east: 0, north: 0 },
    })
  })

  it('forwards flyTo to the active Leaflet map instance via the imperative ref', () => {
    function Probe() {
      const ref = React.useRef<BaseMapHandle>(null)
      return (
        <>
          <button type="button" onClick={() => ref.current?.flyTo(1, 2, 10)}>
            Fly
          </button>
          <BaseMap ref={ref} center={CENTER} zoom={13} />
        </>
      )
    }
    const { getByRole } = renderWithProviders(<Probe />)

    getByRole('button', { name: 'Fly' }).click()

    expect(leafletMapStub.flyTo).toHaveBeenCalledWith([1, 2], 10)
  })
})

describe('BaseMap areas and camera control', () => {
  const ZONE = {
    id: 'zone',
    color: 'var(--chart-processed)',
    points: [
      { latitude: 1, longitude: 2 },
      { latitude: 3, longitude: 4 },
      { latitude: 5, longitude: 6 },
    ],
  }
  const PLACES = [
    { latitude: 1, longitude: 2 },
    { latitude: 3, longitude: 4 },
  ]

  function Probe({ zoomButtons }: Readonly<{ zoomButtons?: boolean }>) {
    const ref = React.useRef<BaseMapHandle>(null)
    return (
      <>
        <button type="button" onClick={() => ref.current?.fitTo(PLACES, 15)}>
          Fit
        </button>
        <button type="button" onClick={() => ref.current?.fitTo(PLACES)}>
          Fit any
        </button>
        <button type="button" onClick={() => ref.current?.zoomIn()}>
          In
        </button>
        <button type="button" onClick={() => ref.current?.zoomOut()}>
          Out
        </button>
        <BaseMap
          ref={ref}
          center={CENTER}
          zoom={13}
          polygons={[ZONE]}
          showNavigationControl={zoomButtons}
        />
      </>
    )
  }

  beforeEach(() => {
    envOverride.mapBaseLayer = 'osm'
    envOverride.mapTileUrl = TILES
    document.documentElement.style.setProperty('--chart-processed', '#1a9e74')
  })
  afterEach(() => document.documentElement.style.removeProperty('--chart-processed'))

  it('fits to places with no zoom limit of its own - MapLibre keeps its own', () => {
    const { getByRole } = renderWithProviders(<Probe />)
    getByRole('button', { name: 'Fit any' }).click()
    expect(maplibreMapStub.fitBounds).toHaveBeenLastCalledWith(
      [
        [2, 1],
        [4, 3],
      ],
      { padding: 32 },
    )
  })

  it('shows a drawing in view mode as one more area, in its own colour', () => {
    renderWithProviders(
      <BaseMap
        center={CENTER}
        zoom={13}
        polygons={[ZONE]}
        drawing={{
          polygon: ZONE.points,
          mode: 'view',
          onChange: vi.fn(),
          color: 'var(--chart-processed)',
        }}
      />,
    )

    expect(map3dProps.current?.polygons).toEqual([
      { ...ZONE, color: '#1a9e74' },
      { id: 'drawing', points: ZONE.points, color: '#1a9e74' },
    ])
  })

  it('hands MapLibre the areas with their colour resolved, and drives its camera', () => {
    const { getByRole } = renderWithProviders(<Probe />)

    expect(map3dProps.current?.polygons).toEqual([{ ...ZONE, color: '#1a9e74' }])
    getByRole('button', { name: 'Fit' }).click()
    getByRole('button', { name: 'In' }).click()
    getByRole('button', { name: 'Out' }).click()
    // MapLibre's levels are one lower than the tiles'
    expect(maplibreMapStub.fitBounds).toHaveBeenCalledWith(
      [
        [2, 1],
        [4, 3],
      ],
      { padding: 32, maxZoom: 14 },
    )
    expect(maplibreMapStub.zoomIn).toHaveBeenCalled()
    expect(maplibreMapStub.zoomOut).toHaveBeenCalled()
  })

  it('draws the areas on Leaflet and drives its camera, its zoom buttons off on request', () => {
    getWebglSupported.mockReturnValue(false)
    leafletMapStub.fitBounds.mockClear()
    const { getByRole } = renderWithProviders(<Probe zoomButtons={false} />)

    expect(screen.getByTestId('polygon')).toHaveAttribute('data-color', '#1a9e74')
    expect(screen.getByTestId('polygon')).toHaveAttribute('data-points', '3')
    expect(screen.getByTestId('map-leaflet')).toHaveAttribute('data-zoom-control', 'false')
    getByRole('button', { name: 'Fit' }).click()
    getByRole('button', { name: 'In' }).click()
    getByRole('button', { name: 'Out' }).click()
    expect(leafletMapStub.fitBounds).toHaveBeenCalledWith(
      [
        [1, 2],
        [3, 4],
      ],
      { padding: [32, 32], maxZoom: 15 },
    )
    expect(leafletMapStub.zoomIn).toHaveBeenCalled()
    expect(leafletMapStub.zoomOut).toHaveBeenCalled()
  })

  it('does nothing when asked to fit no places', () => {
    maplibreMapStub.fitBounds.mockClear()
    function Empty() {
      const ref = React.useRef<BaseMapHandle>(null)
      return (
        <>
          <button type="button" onClick={() => ref.current?.fitTo([])}>
            Fit
          </button>
          <BaseMap ref={ref} center={CENTER} zoom={13} />
        </>
      )
    }
    renderWithProviders(<Empty />)
      .getByRole('button', { name: 'Fit' })
      .click()
    expect(maplibreMapStub.fitBounds).not.toHaveBeenCalled()
  })
})

describe('BaseMap clusters its points', () => {
  // Three devices on one pole, two a street apart, one far off.
  const POINTS = [
    ...['s1', 's2', 's3'].map((id) => ({ id, latitude: 25.16, longitude: 55.45, color: 'blue' })),
    { id: 'a', latitude: 25.27, longitude: 55.31, color: 'blue', onClick: vi.fn() },
    { id: 'b', latitude: 25.271, longitude: 55.311, color: 'blue' },
    { id: 'z', latitude: 25.1, longitude: 55.2, color: 'blue' },
  ]
  // A city-wide view, in MapLibre's levels (BaseMap reports it one level up).
  const CITY = { zoom: 11, bounds: { west: 54.9, south: 24.9, east: 55.7, north: 25.5 } }

  type Marker = {
    id: string
    count?: number
    label?: string
    color: string
    opacity?: number
    onClick?: () => void
  }
  const markers = () => (map3dProps.current?.markers ?? []) as Marker[]
  const marker = (id: string) => markers().find((item) => item.id === id)
  // the pole's three devices - one cluster at this zoom, which spiderfies as they share a spot
  const stack = () => markers().find((item) => item.count === 3)

  beforeEach(() => {
    envOverride.mapBaseLayer = 'osm'
    envOverride.mapTileUrl = TILES
    // no glide in tests: the frames land at once
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) => ({ matches: query.includes('reduce'), media: query }) as MediaQueryList,
    )
  })
  afterEach(() => vi.restoreAllMocks())

  function renderPoints() {
    renderWithProviders(
      <BaseMap
        center={CENTER}
        zoom={12}
        points={POINTS}
        clusterColor={(members) => (members.length > 2 ? 'red' : 'orange')}
        clusterLabel={(count) => `${String(count)} here`}
      />,
    )
    act(() => {
      ;(map3dProps.current?.onViewportChange as (viewport: unknown) => void)(CITY)
    })
  }

  it('merges points into counted bubbles in the page colour and name, points as they are', () => {
    renderPoints()

    expect(stack()).toMatchObject({ count: 3, label: '3 here', color: 'red' })
    expect(marker('z')).toMatchObject({ color: 'blue' })
    const pair = markers().find((item) => item.count === 2)
    expect(pair).toMatchObject({ label: '2 here', color: 'orange' })
  })

  it('zooms into a cluster that can split', () => {
    renderPoints()
    maplibreMapStub.flyTo.mockClear()

    const pair = markers().find((item) => item.count === 2)
    act(() => pair?.onClick?.())

    // closer in, one level below the tiles' (MapLibre's levels)
    const [[target]] = maplibreMapStub.flyTo.mock.calls as [[{ zoom: number }]]
    expect(target.zoom).toBeGreaterThan(11)
  })

  it('spiderfies points on one spot - legs out, the centre faint - and folds on a map click', () => {
    renderPoints()

    act(() => stack()?.onClick?.())
    expect(stack()?.opacity).toBe(0.35)
    for (const id of ['s1', 's2', 's3']) expect(marker(id)).toBeDefined()
    const legs = (map3dProps.current?.lines ?? []) as { id: string }[]
    expect(legs.filter((line) => line.id.startsWith('spider-leg-'))).toHaveLength(3)

    act(() => (map3dProps.current?.onMapClick as () => void)())
    expect(marker('s1')).toBeUndefined()
    expect(stack()?.opacity ?? 1).toBe(1)
  })

  it('folds a spider when its cluster is clicked again or the map zooms', () => {
    renderPoints()

    act(() => stack()?.onClick?.())
    act(() => stack()?.onClick?.())
    expect(marker('s1')).toBeUndefined()

    act(() => stack()?.onClick?.())
    expect(marker('s1')).toBeDefined()
    act(() => {
      ;(map3dProps.current?.onViewportChange as (viewport: unknown) => void)({ ...CITY, zoom: 13 })
    })
    expect(marker('s1')).toBeUndefined()
  })

  it('clusters on Leaflet the same way', () => {
    getWebglSupported.mockReturnValue(false)
    renderWithProviders(<BaseMap center={CENTER} zoom={12} points={POINTS} />)

    // the Leaflet stub's map reports zoom 9 over an empty box - nothing in view to draw yet
    expect(screen.queryAllByTestId('icon-marker')).toHaveLength(0)
  })
})
