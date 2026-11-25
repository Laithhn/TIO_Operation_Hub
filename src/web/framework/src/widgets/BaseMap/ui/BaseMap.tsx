import * as React from 'react'
import { useMemo } from 'react'
import type { Map as LeafletMapInstance } from 'leaflet'
import type { Map as MapLibreMap, StyleSpecification } from 'maplibre-gl'
import {
  Map3D,
  createMapboxDarkStyle,
  createMapboxLightStyle,
  createMapboxTransformRequest,
  createRasterStyle,
  createVitipStyle,
  type Map3DMarkerData,
  type MapLineData,
  type MapPoint,
  type MapPolygonData,
  type MapPopupData,
  type MapViewport,
} from '@/shared/ui'
import { isWebglSupported } from '@/shared/lib'
import { arcgisExportTileUrl, env, isArcGisMap, mapTileKind } from '@/shared/config'
import { useTheme } from '@/features/theme-toggle'
import type { MapDrawing } from '../lib/drawing'
import { resolveColor } from '../lib/resolveColor'
import type { DrawTarget } from '../lib/terraDraw'
import { LeafletBaseMap } from './LeafletBaseMap'
import { useClusteredMarkers, type ClusterOptions } from './useClusteredMarkers'
import { useMapDrawing } from './useMapDrawing'

/**
 * MapLibre's zoom levels count a 512px world, Leaflet's a 256px one: the same scale is one level
 * lower in MapLibre. BaseMap speaks Leaflet's levels (the raster tiles' own `{z}`), so the flat
 * MapLibre map converts on the way in and out; the 3D Mapbox map keeps its own levels (`zoom3d`).
 */
const RASTER_ZOOM_OFFSET = 1

/** Room around the places when the view fits them on request (px). */
const FIT_PADDING = 32

/** Imperative camera control, for moves a prop can't express (zooming into a clicked cluster, a
 * page's own zoom buttons, "show all" on a list). Engine-agnostic - `BaseMap` resolves it against
 * whichever renderer is active; zoom levels are the tiles' own (`{z}`) on both. */
export interface BaseMapHandle {
  flyTo: (latitude: number, longitude: number, zoom: number) => void
  /** Fits the view to the places, never closer than `maxZoom`. */
  fitTo: (places: readonly MapPoint[], maxZoom?: number) => void
  /** One level in / out, eased - what a page's own +/- buttons call. */
  zoomIn: () => void
  zoomOut: () => void
}

export interface BaseMapProps extends ClusterOptions {
  center: { lat: number; lng: number }
  /** Zoom in the tiles' own levels (`{z}`) - the same on either engine. */
  zoom: number
  /** Overrides `zoom` for the 3D Mapbox map - the pitched camera typically wants a closer zoom
   * than a flat overview. Defaults to `zoom`. */
  zoom3d?: number
  /** The 3D Mapbox map's camera; the flat map is always seen from straight above. */
  pitch?: number
  bearing?: number
  autoRotate?: boolean
  /** The engine's own zoom buttons. Set false where the page draws its own (a map workspace, via
   * the ref's `zoomIn` / `zoomOut`) or its floating panels occupy that corner. */
  showNavigationControl?: boolean
  /** Points BaseMap clusters itself, the same on both engines: nearby points merge into a
   * counted bubble (`clusterColor` / `clusterLabel`), splits and merges glide, a click zooms in
   * until it splits, and points on one spot spiderfy (see useClusteredMarkers). Each point keeps
   * its own click, colour and label. */
  points?: readonly Map3DMarkerData[]
  /** Markers drawn as given, on top of the clustered points - never clustered. */
  markers?: Map3DMarkerData[]
  /** Lines under the markers - a route through places in order (see MapLineData). A `var()`
   * colour is resolved here, for both engines. */
  lines?: readonly MapLineData[]
  /** Areas under the lines and markers - zones, a site's boundary (see MapPolygonData). A `var()`
   * colour is resolved here, for both engines. */
  polygons?: readonly MapPolygonData[]
  /** A shape the user draws or edits - a zone's geofence (see MapDrawing). Drawn with Terra Draw,
   * loaded only once the mode is `draw` or `edit`; in `view` it is one more polygon. */
  drawing?: MapDrawing
  /** Places the view fits to once the map is ready, and again whenever the set changes. */
  fitTo?: readonly MapPoint[]
  /** Never closer than this when fitting, in the tiles' levels. */
  fitMaxZoom?: number
  /** Fired once the map is ready and again whenever a pan/zoom settles - see MapViewport. A
   * clustering consumer needs this to know what to cluster and at what zoom. */
  onViewportChange?: (viewport: MapViewport) => void
  /** Popup anchored to a point, drawn with the active engine's own popup (see MapPopupData) so it
   * tracks the pin instead of floating in a fixed corner of the map. */
  popup?: MapPopupData
  className?: string
  /** MapLibre-only: shown until the style/data finish loading (see Map3D's own doc comment). */
  fallback?: React.ReactNode
  /** Extra react-leaflet layers, rendered on the Leaflet engine only - prefer `markers`, `lines`,
   * `polygons` and `fitTo`, which both engines draw. */
  children?: React.ReactNode
}

/** The base map's tile templates for MapLibre, bottom to top - `env.mapTileUrl` as tiles, or an
 * ArcGIS MapService as its export tiles; the 'esri' base layer's service over them. */
function rasterTiles(): string[] {
  const base =
    mapTileKind(env.mapTileUrl) === 'arcgis' ? arcgisExportTileUrl(env.mapTileUrl) : env.mapTileUrl
  const overlay =
    env.mapBaseLayer === 'esri' && env.mapEsriDynamicUrl
      ? [arcgisExportTileUrl(env.mapEsriDynamicUrl)]
      : []
  return [base, ...overlay]
}

/** The style MapLibre draws: Mapbox's 3D buildings when that's asked for and possible; the VITIP
 * style over OpenStreetMap vector data; else the site's own raster tiles. */
function useMapLibreStyle(dark: boolean): { style: StyleSpecification; isMapbox: boolean } {
  return useMemo(() => {
    const wantsMapbox = env.mapBaseLayer === 'mapbox' && mapTileKind(env.mapTileUrl) !== 'arcgis'
    const mapbox = wantsMapbox
      ? (dark ? createMapboxDarkStyle : createMapboxLightStyle)(env.mapboxAccessToken)
      : null
    if (mapbox) return { style: mapbox, isMapbox: true }
    if (mapTileKind(env.mapTileUrl) === 'vector') {
      return {
        style: createVitipStyle({ source: env.mapTileUrl, glyphs: env.mapGlyphsUrl, dark }),
        isMapbox: false,
      }
    }
    const raster = createRasterStyle({
      tiles: rasterTiles(),
      attribution: env.mapAttribution,
    })
    return { style: raster, isMapbox: false }
  }, [dark])
}

/**
 * The one base map every map-bearing page renders through - see the Maps & real-time data
 * section in CLAUDE.md. Picks the engine so no page hand-rolls it:
 *
 * - **MapLibre** wherever the machine has a GPU (hardware WebGL2 - `isWebglSupported`): a flat
 *   raster map over `env.mapTileUrl` (an ArcGIS MapService as its export tiles), with the 'esri'
 *   base layer's service over it - or, for the 'mapbox' base layer with a token, Mapbox's tilted
 *   3D buildings (internet-dependent, a sales-demo capability).
 * - **Leaflet** everywhere else (`LeafletBaseMap`) - the same base, offline-capable and drawn
 *   without a GPU: the mission-critical fallback for GPU-less dark sites, never a second-class map.
 *
 * Markers, lines, fitting and the popup are plain data both engines draw the same, so a page never
 * needs to know which one it got. MapLibre stays in its own lazy chunk (`Map3D`): a GPU-less site
 * never downloads it.
 */
export const BaseMap = React.forwardRef<BaseMapHandle, BaseMapProps>(function BaseMap(
  {
    center,
    zoom,
    zoom3d,
    pitch,
    bearing,
    autoRotate = false,
    showNavigationControl,
    points,
    clusterColor,
    clusterLabel,
    markers = [],
    lines,
    polygons,
    drawing,
    fitTo,
    fitMaxZoom,
    onViewportChange,
    popup,
    className,
    fallback = null,
    children,
  },
  ref,
) {
  const { mode } = useTheme()
  const dark = mode === 'dark'
  // The dark theme's filter is for raster tiles only: an ArcGIS map (any form - a MapService, its
  // cached tiles) keeps the server's own colours, on both engines, and the VITIP vector style has
  // its own dark palette (Leaflet, which draws OSM's images for it, still filters those).
  const darkTiles = dark && !isArcGisMap(env.mapTileUrl)
  const isVector = mapTileKind(env.mapTileUrl) === 'vector'
  const webglAvailable = useMemo(() => isWebglSupported(), [])
  const leafletMapRef = React.useRef<LeafletMapInstance | null>(null)
  const maplibreMapRef = React.useRef<MapLibreMap | null>(null)
  const { style, isMapbox } = useMapLibreStyle(dark)
  // The engine's map for the drawing layer - state, not just the refs, so the drawing starts once
  // it exists.
  const [drawTarget, setDrawTarget] = React.useState<DrawTarget | null>(null)
  useMapDrawing({ drawing, target: drawTarget, styleKey: dark ? 'dark' : 'light' })
  // The flat MapLibre map counts zoom one level lower than the tiles' `{z}` (see the constant).
  const zoomOffset = isMapbox ? 0 : RASTER_ZOOM_OFFSET

  const flyTo = (latitude: number, longitude: number, targetZoom: number) => {
    leafletMapRef.current?.flyTo([latitude, longitude], targetZoom)
    maplibreMapRef.current?.flyTo({ center: [longitude, latitude], zoom: targetZoom - zoomOffset })
  }

  // The view as it settles, in the tiles' levels - what the clustering works from.
  const [viewport, setViewport] = React.useState<MapViewport | null>(null)
  const reportViewport = (next: MapViewport) => {
    setViewport(next)
    onViewportChange?.(next)
  }
  const clustered = useClusteredMarkers({ points, viewport, flyTo, clusterColor, clusterLabel })
  const allMarkers = [...clustered.markers, ...markers]
  const allLines = [...(lines ?? []), ...clustered.legs]

  React.useImperativeHandle(ref, () => ({
    flyTo,
    fitTo: (places, maxZoom) => {
      if (places.length === 0) return
      const corners = places.map((place) => [place.latitude, place.longitude] as [number, number])
      leafletMapRef.current?.fitBounds(corners, { padding: [FIT_PADDING, FIT_PADDING], maxZoom })
      const longitudes = places.map((place) => place.longitude)
      const latitudes = places.map((place) => place.latitude)
      maplibreMapRef.current?.fitBounds(
        [
          [Math.min(...longitudes), Math.min(...latitudes)],
          [Math.max(...longitudes), Math.max(...latitudes)],
        ],
        // no `maxZoom: undefined`: MapLibre spreads it over its own limit, and a fit to an undefined
        // limit goes nowhere
        maxZoom === undefined
          ? { padding: FIT_PADDING }
          : { padding: FIT_PADDING, maxZoom: maxZoom - zoomOffset },
      )
    },
    zoomIn: () => {
      leafletMapRef.current?.zoomIn()
      maplibreMapRef.current?.zoomIn()
    },
    zoomOut: () => {
      leafletMapRef.current?.zoomOut()
      maplibreMapRef.current?.zoomOut()
    },
  }))

  const resolvedLines = allLines.map((line) => ({ ...line, color: resolveColor(line.color) }))
  // In view mode the drawing is one more polygon; while it's drawn or edited Terra Draw shows it.
  const shown =
    drawing?.mode === 'view' && drawing.polygon && drawing.polygon.length >= 3
      ? [
          {
            id: 'drawing',
            points: drawing.polygon,
            color: drawing.color ?? 'var(--primary)',
          },
        ]
      : []
  const resolvedPolygons = [...(polygons ?? []), ...shown].map((polygon) => ({
    ...polygon,
    color: resolveColor(polygon.color),
  }))

  if (!webglAvailable) {
    return (
      <LeafletBaseMap
        center={center}
        zoom={zoom}
        markers={allMarkers}
        lines={resolvedLines}
        polygons={resolvedPolygons}
        fitTo={fitTo}
        fitMaxZoom={fitMaxZoom}
        dark={darkTiles}
        zoomControl={showNavigationControl}
        onViewportChange={reportViewport}
        onMapClick={clustered.collapse}
        onMapReady={(map) => {
          leafletMapRef.current = map
          setDrawTarget({ engine: 'leaflet', map })
        }}
        popup={popup}
        className={className}
      >
        {children}
      </LeafletBaseMap>
    )
  }

  return (
    <Map3D
      longitude={center.lng}
      latitude={center.lat}
      zoom={isMapbox ? (zoom3d ?? zoom) : zoom - zoomOffset}
      pitch={isMapbox ? pitch : 0}
      bearing={isMapbox ? bearing : 0}
      mapStyle={style}
      transformRequest={isMapbox ? createMapboxTransformRequest(env.mapboxAccessToken) : undefined}
      markers={allMarkers}
      lines={resolvedLines}
      polygons={resolvedPolygons}
      fitTo={fitTo}
      fitMaxZoom={fitMaxZoom === undefined ? undefined : fitMaxZoom - zoomOffset}
      // Leaflet's dark filter on the raster tiles; Mapbox's styles are dark themselves.
      darkTiles={darkTiles && !isMapbox && !isVector}
      onViewportChange={(next) => reportViewport({ ...next, zoom: next.zoom + zoomOffset })}
      onMapClick={clustered.collapse}
      onMapReady={(map) => {
        maplibreMapRef.current = map
        setDrawTarget({ engine: 'maplibre', map })
      }}
      popup={popup}
      autoRotate={isMapbox && autoRotate}
      showNavigationControl={showNavigationControl}
      className={className}
      fallback={fallback}
    />
  )
})
