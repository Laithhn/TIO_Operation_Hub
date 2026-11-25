import * as React from 'react'
import { createPortal } from 'react-dom'
import MapGl, { Marker, NavigationControl, Popup, useMap, type MapRef } from 'react-map-gl/maplibre'
import type { Map as MapLibreMap, RequestTransformFunction, StyleSpecification } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// maplibre-gl v6 requires an explicit worker URL under a bundler (no more implicit blob-URL
// worker). `?worker&url` (not plain `?url`) is required: the worker module imports a sibling
// maplibre-gl-shared.mjs chunk, which only `?worker&url` preserves as a self-contained bundle -
// `?url` alone emits the worker file verbatim and it fails on its first import, silently
// breaking every vector tile load. `<MapGl workerUrl>` forwards this straight into
// maplibre-gl's own `setWorkerUrl()` (@vis.gl/react-maplibre's setGlobals).
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { cn } from '@/shared/lib'
import {
  MAP_DARK_CANVAS_CLASS_NAME,
  buildIconMarkerElement,
  clusterBubbleSize,
  labelledMarkerStyle,
} from './mapStyles'
// The dark filter rule (`.map-dark-canvas .maplibregl-canvas`) - shared with Leaflet's tiles.
import './Map.css'

/**
 * Generic point marker rendered as a glowing status dot (the command-center
 * site-marker look, ported from Vitip.One.UI's mapbox-map.tsx). Kept as plain
 * data - not react-map-gl components - so pages can describe markers without
 * importing react-map-gl themselves, which would defeat this module's lazy
 * chunking (see the module comment below).
 */
export interface Map3DMarkerData {
  id: string
  longitude: number
  latitude: number
  /** Any CSS color - typically a theme token, e.g. 'var(--success)'. */
  color: string
  /** Accessible name; also the native tooltip. */
  label?: string
  onClick?: () => void
  /** Set only on a *cluster* marker - how many individual points it stands in for. Renders as a
   * larger bubble with the count inside instead of a plain dot. Absent on a single point. */
  count?: number
  /** Text inside the marker (a stop's number) - draws a labelled disc instead of a status dot. */
  text?: string
  /** A labelled marker drawn as a ring on the card colour instead of a filled disc. */
  hollow?: boolean
  /** A labelled marker's text colour; defaults to off-white on a filled disc, the foreground on
   * a hollow one. */
  textColor?: string
  /** How opaque the marker is, 0 to 1 - set while it fades in or out as clusters change. */
  opacity?: number
  /**
   * An icon to draw the point as (a device's type) - an SVG address, used as a mask so any
   * single-colour glyph works. `color` then marks it as a square at its bottom end. Ignored on a
   * cluster and a labelled (`text`) marker.
   */
  icon?: string
}

/** A place on the map. */
export interface MapPoint {
  latitude: number
  longitude: number
}

/** A line through places in order (a route), drawn by whichever engine is active. */
export interface MapLineData {
  id: string
  points: readonly MapPoint[]
  /** A concrete colour - BaseMap resolves a `var()` token before handing it to an engine. */
  color: string
  /** Stroke width in px. */
  width?: number
}

/** An area (a zone, a site's boundary), drawn by whichever engine is active: filled, outlined. */
export interface MapPolygonData {
  id: string
  /** The outline's corners in order; it closes itself. */
  points: readonly MapPoint[]
  /** A concrete colour for the outline and the fill - BaseMap resolves a `var()` token. */
  color: string
  /** The fill's opacity, 0 to 1. */
  fillOpacity?: number
  /** The outline's width in px. */
  width?: number
}

/** A polygon's fill when it names none - the area shows, the map under it still reads. */
const POLYGON_FILL_OPACITY = 0.15

/** What the camera currently shows - the input a viewport-aware consumer (clustering, viewport
 * culling) needs from whichever engine is active. Longitudes/latitudes in degrees; `zoom` is the
 * engine's own fractional zoom, so round it before using it as a discrete level. */
export interface MapViewport {
  zoom: number
  bounds: { west: number; south: number; east: number; north: number }
}

/**
 * A popup anchored to a point on the map, rendered by whichever engine is active using its own
 * native popup (so it tracks the pin while panning/zooming, which a DOM overlay beside the map
 * cannot). Kept as plain data - like Map3DMarkerData - so a consumer describes the popup without
 * importing react-map-gl or react-leaflet itself.
 */
export interface MapPopupData {
  latitude: number
  longitude: number
  content: React.ReactNode
  onClose: () => void
}

export interface Map3DViewProps {
  longitude: number
  latitude: number
  zoom: number
  /** Zoom-out floor, forwarded straight to MapLibre. Omit to leave MapLibre's own default in
   * place. */
  minZoom?: number
  pitch?: number
  bearing?: number
  /** A MapLibre style JSON (or URL to one) from the site's own offline vector/raster tile
   * source - this component has no built-in style, see the Maps & real-time data section in
   * CLAUDE.md (building-height vector data for `fill-extrusion` layers is rarely available at a
   * dark site; a plain pitched raster style is a valid fallback). */
  mapStyle: string | StyleSpecification
  /** Only needed for styles whose sources require patching sub-requests (e.g.
   * `createMapboxTransformRequest` for the Mapbox-hosted dark style in mapStyles.ts). */
  transformRequest?: RequestTransformFunction
  /** Glowing status-dot markers (see Map3DMarkerData). */
  markers?: Map3DMarkerData[]
  /** Lines drawn under the markers (see MapLineData). */
  lines?: readonly MapLineData[]
  /** Areas drawn under the lines and markers (see MapPolygonData). */
  polygons?: readonly MapPolygonData[]
  /** Places the view fits to once the map is ready, and again whenever the set changes. */
  fitTo?: readonly MapPoint[]
  /** Never closer than this when fitting (MapLibre's zoom). */
  fitMaxZoom?: number
  /** Draws the map's tiles through the dark theme's filter - the same CSS filter Leaflet's tiles
   * get (Map.css), on the canvas only, so lines and markers keep their colours. */
  darkTiles?: boolean
  /** A click on the map itself, not on a marker - closes what a marker opened (a spiderfied
   * cluster). */
  onMapClick?: () => void
  /** Fired once the map is ready and again on every `moveend` (pan/zoom settled). A
   * viewport-aware consumer - clustering, say - can't render anything until the first of these
   * arrives, which is why it also fires on load rather than only on movement. */
  onViewportChange?: (viewport: MapViewport) => void
  /** The underlying MapLibre map, once constructed - for imperative camera moves (`flyTo`) that
   * a prop can't express. See BaseMap's own ref for the engine-agnostic version. */
  onMapReady?: (map: MapLibreMap) => void
  /** Anchored popup, drawn with MapLibre's own `<Popup>` (see MapPopupData). */
  popup?: MapPopupData
  /** Gentle idle camera rotation (~0.25°/1.2s), paused while the user drags/pitches/rotates
   * and resumed when the map goes idle - ported from Vitip.One.UI's command-center map. */
  autoRotate?: boolean
  /** Set false on surfaces whose own floating panels occupy the control's corner
   * (e.g. the home dashboard) - the zoom/compass widget otherwise pokes out from
   * behind them. Defaults to shown. */
  showNavigationControl?: boolean
  /** Shown as an overlay on top of the map until MapLibre's `load` event fires (style + initial
   * tiles/glyphs ready) - the map instance itself mounts near-instantly once this chunk is
   * cached, so without this the container sits visibly empty for however long the style/data
   * takes to load, which can be much longer than the chunk fetch this same node is used as the
   * Suspense fallback for (see `Map3D.tsx`). */
  fallback?: React.ReactNode
  className?: string
  children?: React.ReactNode
}

/** A marker's click: its own action, kept off the map - a click on a marker isn't a click on the
 * map, which would close what the marker opens. */
function markerClick(marker: Map3DMarkerData) {
  const onClick = marker.onClick
  if (!onClick) return undefined
  return (event: { originalEvent: MouseEvent }) => {
    event.originalEvent.stopPropagation()
    onClick()
  }
}

/** A marker's element style: a pointer when it does something, its opacity while it fades. */
const markerStyle = (marker: Map3DMarkerData): React.CSSProperties => ({
  cursor: marker.onClick ? 'pointer' : 'default',
  opacity: marker.opacity ?? 1,
  pointerEvents: marker.onClick || (marker.opacity ?? 1) >= 1 ? 'auto' : 'none',
})

/** Room around the places when the view fits them (px). */
const FIT_PADDING = 32
/** How long the view takes to glide to the places (ms) - an eased zoom, like Leaflet's. */
const FIT_DURATION_MS = 800

/**
 * The areas and lines, as SVG over the map's canvas and under its markers: the canvas carries the
 * dark filter (`darkTiles`), so a shape drawn on it would be tinted along with the tiles.
 * Re-projected on every camera frame, so it moves with the map during a zoom.
 */
function ShapeOverlay({
  lines = [],
  polygons = [],
}: Readonly<{ lines?: readonly MapLineData[]; polygons?: readonly MapPolygonData[] }>) {
  const map = useMap().current?.getMap()
  // One layer element for the overlay's life; the effect puts it into the map and takes it out.
  const [host] = React.useState(() => {
    const layer = document.createElement('div')
    layer.style.cssText = 'position:absolute;inset:0;pointer-events:none'
    return layer
  })
  const [, setFrame] = React.useState(0)

  React.useEffect(() => {
    if (!map) return
    // Inside the canvas container, right after the canvas: markers are appended after it, so
    // they stay on top - the same order as the line layer it replaces.
    map.getCanvasContainer().insertBefore(host, map.getCanvas().nextSibling)
    const redraw = () => setFrame((frame) => frame + 1)
    map.on('move', redraw)
    map.on('resize', redraw)
    return () => {
      map.off('move', redraw)
      map.off('resize', redraw)
      host.remove()
    }
  }, [map, host])

  if (!map) return null
  const pointsOf = (shape: { points: readonly MapPoint[] }) =>
    shape.points
      .map((point) => {
        const { x, y } = map.project([point.longitude, point.latitude])
        return `${String(x)},${String(y)}`
      })
      .join(' ')
  return createPortal(
    <svg aria-hidden width="100%" height="100%" style={{ overflow: 'visible' }}>
      {polygons.map((polygon) => (
        <polygon
          key={polygon.id}
          points={pointsOf(polygon)}
          fill={polygon.color}
          fillOpacity={polygon.fillOpacity ?? POLYGON_FILL_OPACITY}
          stroke={polygon.color}
          strokeWidth={polygon.width ?? 2}
          strokeLinejoin="round"
        />
      ))}
      {lines.map((line) => (
        <polyline
          key={line.id}
          points={pointsOf(line)}
          fill="none"
          stroke={line.color}
          strokeWidth={line.width ?? 3}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
    </svg>,
    host,
  )
}

/** The box around the places, as MapLibre's `[[west, south], [east, north]]`. */
function boundsOf(points: readonly MapPoint[]): [[number, number], [number, number]] {
  const longitudes = points.map((point) => point.longitude)
  const latitudes = points.map((point) => point.latitude)
  return [
    [Math.min(...longitudes), Math.min(...latitudes)],
    [Math.max(...longitudes), Math.max(...latitudes)],
  ]
}

/** A status dot (or a cluster's counted bubble), glowing in its own colour. */
/** A point drawn as its icon (`marker.icon`) - the same DOM Leaflet's divIcon gets. */
function IconMarker({ marker, icon }: Readonly<{ marker: Map3DMarkerData; icon: string }>) {
  const hostRef = React.useRef<HTMLSpanElement>(null)
  const { color, label } = marker
  React.useEffect(() => {
    const host = hostRef.current
    if (!host) return
    host.replaceChildren(buildIconMarkerElement({ icon, color, label }))
  }, [icon, color, label])
  return (
    <Marker
      longitude={marker.longitude}
      latitude={marker.latitude}
      anchor="center"
      onClick={markerClick(marker)}
      style={markerStyle(marker)}
    >
      <span ref={hostRef} className="block" />
    </Marker>
  )
}

function StatusDotMarker({ marker }: Readonly<{ marker: Map3DMarkerData }>) {
  if (marker.icon && marker.count === undefined) {
    return <IconMarker marker={marker} icon={marker.icon} />
  }
  return (
    // Click handled by the Marker itself - MapLibre's marker wrapper is
    // already role="button", so an inner <button> would be a nested
    // interactive (a serious axe violation, caught by the a11y e2e suite).
    <Marker
      longitude={marker.longitude}
      latitude={marker.latitude}
      anchor="center"
      onClick={markerClick(marker)}
      style={markerStyle(marker)}
    >
      <span className="relative block" title={marker.label}>
        {/* Glow halo, pulsing in the marker's own status color. */}
        <span
          aria-hidden
          style={{
            position: 'absolute',
            inset: -6,
            borderRadius: 999,
            boxShadow: `0 0 20px 6px color-mix(in srgb, ${marker.color} 35%, transparent)`,
            animation: 'map-marker-pulse 2.4s ease-in-out infinite',
          }}
        />
        <span
          aria-hidden
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: clusterBubbleSize(marker.count),
            height: clusterBubbleSize(marker.count),
            borderRadius: 999,
            background: marker.color,
            border: '2px solid var(--brand-off-white)',
            boxShadow: '0 1px 4px rgba(0, 0, 0, 0.4)',
            color: 'var(--brand-off-white)',
            fontSize: 'var(--type-xs)', // caption step of the type scale (theme.css)
            fontWeight: 700,
            lineHeight: 1,
          }}
        >
          {marker.count}
        </span>
      </span>
    </Marker>
  )
}

// Not exported from shared/ui's index.ts barrel on purpose - only reached via Map3D.tsx's
// React.lazy(() => import('./Map3DView')), so maplibre-gl/react-map-gl code-split into their own
// chunk instead of bundling into every page that imports anything else from shared/ui. See the
// Deployment environment hard rule in CLAUDE.md (most client hardware has no GPU).
export default function Map3DView({
  longitude,
  latitude,
  zoom,
  minZoom,
  pitch = 60,
  bearing = -20,
  mapStyle,
  transformRequest,
  markers,
  lines,
  polygons,
  fitTo,
  fitMaxZoom,
  darkTiles = false,
  onMapClick,
  onViewportChange,
  onMapReady,
  popup,
  autoRotate = false,
  showNavigationControl = true,
  fallback,
  className,
  children,
}: Map3DViewProps) {
  const mapRef = React.useRef<MapRef>(null)
  // react-map-gl constructs the underlying MapLibre map asynchronously - `mapRef.current` is
  // still null on this component's first mount effect, and since that effect only depended on
  // `autoRotate` (a static prop), it would silently no-op forever once it missed the map's
  // construction. `onLoad` (below) flips this once the map instance genuinely exists, giving the
  // auto-rotate effect a real trigger to run again.
  const [mapLoaded, setMapLoaded] = React.useState(false)
  // The style is in - the camera can move and the viewport means something. Comes well before
  // `load`, which also waits for the first tiles.
  const [styleReady, setStyleReady] = React.useState(false)

  React.useEffect(() => {
    if (!autoRotate || !mapLoaded) return
    const map = mapRef.current?.getMap()
    if (!map) return

    let timer: number | null = null
    const stopSpin = () => {
      if (timer !== null) {
        window.clearInterval(timer)
        timer = null
      }
    }
    const startSpin = () => {
      stopSpin()
      timer = window.setInterval(() => {
        const nextBearing = (map.getBearing() + 0.25) % 360
        map.easeTo({ bearing: nextBearing, duration: 1000, easing: (t) => t })
      }, 1200)
    }
    const resumeSpin = () => {
      if (timer === null) startSpin()
    }
    // easeTo()'s own bearing change fires 'rotatestart' too, not just user drags - without this
    // check, startSpin's own tick would immediately stop itself via this same handler. MapLibre
    // only attaches `originalEvent` to camera events that trace back to a real user DOM event,
    // so it's the standard way to tell "user grabbed the map" apart from "we just animated it".
    const stopSpinOnUserInteraction = (e: { originalEvent?: unknown }) => {
      if (e.originalEvent) stopSpin()
    }

    startSpin()
    map.on('dragstart', stopSpinOnUserInteraction)
    map.on('pitchstart', stopSpinOnUserInteraction)
    map.on('rotatestart', stopSpinOnUserInteraction)
    map.on('idle', resumeSpin)
    return () => {
      stopSpin()
      map.off('dragstart', stopSpinOnUserInteraction)
      map.off('pitchstart', stopSpinOnUserInteraction)
      map.off('rotatestart', stopSpinOnUserInteraction)
      map.off('idle', resumeSpin)
    }
  }, [autoRotate, mapLoaded])

  // The map from the event that fired, when there is one: the first `styledata` can come before
  // react-map-gl has set its ref, and the first report must not be lost - clustering waits for it.
  const reportViewport = React.useCallback(
    (event?: { target?: MapLibreMap }) => {
      const map = event?.target ?? mapRef.current?.getMap()
      if (!map || !onViewportChange) return
      const bounds = map.getBounds()
      onViewportChange({
        zoom: map.getZoom(),
        bounds: {
          west: bounds.getWest(),
          south: bounds.getSouth(),
          east: bounds.getEast(),
          north: bounds.getNorth(),
        },
      })
    },
    [onViewportChange],
  )

  // Like Leaflet: the map opens on its centre and zoom, then glides to the places as soon as its
  // style is in (not waiting for tiles), and again whenever the set (not just its array) changes.
  const fitKey = fitTo
    ?.map((point) => `${String(point.latitude)},${String(point.longitude)}`)
    .join('|')
  React.useEffect(() => {
    const map = mapRef.current?.getMap()
    if (!styleReady || !map || !fitTo || fitTo.length === 0) return
    // no `maxZoom: undefined`: MapLibre spreads it over its own limit, and a fit to an undefined
    // limit goes nowhere
    map.fitBounds(boundsOf(fitTo), {
      padding: FIT_PADDING,
      duration: FIT_DURATION_MS,
      ...(fitMaxZoom === undefined ? {} : { maxZoom: fitMaxZoom }),
    })
    // the places are read through fitKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styleReady, fitKey, fitMaxZoom])

  const handleStyleData = (event: { target: MapLibreMap }) => {
    if (styleReady) return
    setStyleReady(true)
    onMapReady?.(event.target)
    reportViewport(event)
  }

  const handleLoad = () => {
    setMapLoaded(true)
  }

  return (
    // isolate: MapLibre's own controls carry a z-index that otherwise stacks against the
    // page's global context - see the .leaflet-container isolation comment in Map.css for the
    // same issue on the 2D map (confirmed showing above the mobile nav drawer without this).
    <div className={cn('relative isolate', darkTiles && MAP_DARK_CANVAS_CLASS_NAME, className)}>
      {fallback && !mapLoaded && <div className="absolute inset-0 z-10">{fallback}</div>}
      <MapGl
        ref={mapRef}
        initialViewState={{ longitude, latitude, zoom, pitch, bearing }}
        minZoom={minZoom}
        mapStyle={mapStyle}
        transformRequest={transformRequest}
        workerUrl={maplibreWorkerUrl}
        // No attribution strip (the "© OpenStreetMap contributors | MapLibre" box) - a design call.
        attributionControl={false}
        onLoad={handleLoad}
        onStyleData={handleStyleData}
        onClick={() => onMapClick?.()}
        onMoveEnd={reportViewport}
        style={{ width: '100%', height: '100%' }}
      >
        {showNavigationControl && <NavigationControl />}
        {((lines?.length ?? 0) > 0 || (polygons?.length ?? 0) > 0) && (
          <ShapeOverlay lines={lines} polygons={polygons} />
        )}
        {markers?.map((marker) =>
          marker.text === undefined ? (
            <StatusDotMarker key={marker.id} marker={marker} />
          ) : (
            <Marker
              key={marker.id}
              longitude={marker.longitude}
              latitude={marker.latitude}
              anchor="center"
              onClick={marker.onClick}
              style={{ cursor: marker.onClick ? 'pointer' : 'default' }}
            >
              <span
                role="img"
                aria-label={marker.label}
                title={marker.label}
                style={labelledMarkerStyle(marker) as React.CSSProperties}
              >
                {marker.text}
              </span>
            </Marker>
          ),
        )}
        {popup && (
          // closeOnClick={false}: the click that opens this popup is a marker click, which
          // MapLibre also reports as a map click - leaving the default on would close the popup
          // in the same tick it opened.
          <Popup
            longitude={popup.longitude}
            latitude={popup.latitude}
            anchor="bottom"
            offset={16}
            closeOnClick={false}
            onClose={popup.onClose}
            maxWidth="none"
          >
            {popup.content}
          </Popup>
        )}
        {children}
      </MapGl>
    </div>
  )
}
