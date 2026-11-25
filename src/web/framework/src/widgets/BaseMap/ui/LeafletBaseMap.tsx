import * as React from 'react'
import L from 'leaflet'
import { CircleMarker, Marker, Polygon, Polyline, Popup, useMap, useMapEvents } from 'react-leaflet'
import type { Map as LeafletMapInstance } from 'leaflet'
import {
  LeafletMap,
  MAP_ICON_MARKER_SIZE,
  MAP_LABELLED_MARKER_SIZE,
  MAP_POINT_MARKER_SIZE,
  buildIconMarkerElement,
  clusterBubbleSize,
  labelledMarkerStyle,
  type Map3DMarkerData,
  type MapLineData,
  type MapPoint,
  type MapPolygonData,
  type MapPopupData,
  type MapViewport,
} from '@/shared/ui'
import { OSM_RASTER_TILE_URL, env, mapTileKind } from '@/shared/config'
import { resolveColor } from '../lib/resolveColor'
import './BaseMap.css'

const EsriDynamicLayerLazy = React.lazy(() => import('./EsriDynamicLayer'))

/** Room around the places when the view fits them (px). */
const FIT_PADDING = 32
/** A polygon's fill when it names none - the same as MapLibre's (Map3DView). */
const POLYGON_FILL_OPACITY = 0.15

export interface LeafletBaseMapProps {
  center: { lat: number; lng: number }
  zoom: number
  markers: Map3DMarkerData[]
  lines?: readonly MapLineData[]
  polygons?: readonly MapPolygonData[]
  fitTo?: readonly MapPoint[]
  fitMaxZoom?: number
  /** Draws the tiles through the dark theme's filter (BaseMap leaves an ArcGIS map out). */
  dark: boolean
  /** Leaflet's own +/- buttons. */
  zoomControl?: boolean
  onViewportChange?: (viewport: MapViewport) => void
  onMapReady: (map: LeafletMapInstance) => void
  /** A click on the map itself, not on a marker. */
  onMapClick?: () => void
  popup?: MapPopupData
  className?: string
  children?: React.ReactNode
}

/**
 * Bridges react-leaflet's hook-only APIs (which must run inside <MapContainer>) up to BaseMap:
 * reports the viewport on load and after every settled move, and hands the map instance to the
 * imperative handle. Rendered as a child of LeafletMap, which already forwards children into
 * MapContainer - so this needs no change to the shared Map primitive itself.
 */
function LeafletViewportBridge({
  onViewportChange,
  onMapReady,
  onMapClick,
}: Readonly<{
  onViewportChange?: (viewport: MapViewport) => void
  onMapReady: (map: LeafletMapInstance) => void
  onMapClick?: () => void
}>) {
  const report = (map: LeafletMapInstance) => {
    if (!onViewportChange) return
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
  }

  const map = useMap()
  useMapEvents({
    moveend: () => report(map),
    zoomend: () => report(map),
    click: () => onMapClick?.(),
  })

  React.useEffect(() => {
    onMapReady(map)
    report(map)
    // Mount-time handshake: `map` is stable for the container's lifetime, and `report`/the
    // callbacks are recreated every render, so depending on them would re-fire this on each one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map])

  return null
}

/** Fits the view to the places once known, and again whenever the set (not its array) changes. */
function FitToPlaces({
  places,
  maxZoom,
}: Readonly<{ places: readonly MapPoint[]; maxZoom?: number }>) {
  const map = useMap()
  const key = places
    .map((place) => `${String(place.latitude)},${String(place.longitude)}`)
    .join('|')
  React.useEffect(() => {
    if (places.length === 0) return
    map.fitBounds(
      places.map((place) => [place.latitude, place.longitude] as [number, number]),
      { padding: [FIT_PADDING, FIT_PADDING], maxZoom },
    )
    // the places are read through `key`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key, maxZoom])
  return null
}

const CLUSTER_ICON_CLASS_NAME = 'map-cluster-icon'

/** Leaflet's `divIcon` accepts an HTMLElement as well as an HTML string - building the node
 * directly keeps the count and label as text/attribute values rather than interpolating them
 * into markup, so there is no escaping to get right in the one place this app hands content to a
 * library instead of rendering JSX. */
function buildClusterIcon(marker: Map3DMarkerData, color: string): L.DivIcon {
  const size = clusterBubbleSize(marker.count)
  const label = marker.label ?? String(marker.count)

  const bubble = document.createElement('span')
  bubble.setAttribute('role', 'img')
  bubble.setAttribute('aria-label', label)
  bubble.title = label
  bubble.style.width = `${size}px`
  bubble.style.height = `${size}px`
  bubble.style.background = color
  bubble.textContent = String(marker.count)

  return L.divIcon({
    className: CLUSTER_ICON_CLASS_NAME,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: bubble,
  })
}

/** A marker with text inside (a numbered stop), the same look MapLibre's DOM marker gets. */
function buildLabelledIcon(marker: Map3DMarkerData): L.DivIcon {
  const size = MAP_LABELLED_MARKER_SIZE
  const disc = document.createElement('span')
  disc.setAttribute('role', 'img')
  if (marker.label) {
    disc.setAttribute('aria-label', marker.label)
    disc.title = marker.label
  }
  disc.textContent = marker.text ?? ''
  Object.assign(disc.style, labelledMarkerStyle(marker))

  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: disc,
  })
}

/** A point drawn as its icon (`marker.icon`), the same look MapLibre's DOM marker gets. */
function buildPointIcon(marker: Map3DMarkerData, icon: string): L.DivIcon {
  const size = MAP_ICON_MARKER_SIZE
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: buildIconMarkerElement({ icon, color: resolveColor(marker.color), label: marker.label }),
  })
}

function LeafletMarker({ marker }: Readonly<{ marker: Map3DMarkerData }>) {
  const eventHandlers = marker.onClick ? { click: marker.onClick } : undefined
  const opacity = marker.opacity ?? 1
  if (marker.text !== undefined) {
    return (
      <Marker
        position={[marker.latitude, marker.longitude]}
        icon={buildLabelledIcon(marker)}
        opacity={opacity}
        eventHandlers={eventHandlers}
      />
    )
  }
  if (marker.icon && marker.count === undefined) {
    return (
      <Marker
        position={[marker.latitude, marker.longitude]}
        icon={buildPointIcon(marker, marker.icon)}
        opacity={opacity}
        eventHandlers={eventHandlers}
      />
    )
  }
  if (marker.count !== undefined) {
    // A CircleMarker is an SVG path and can't hold a text label, so a cluster is a divIcon
    // Marker instead - the count has to be readable inside the bubble.
    return (
      <Marker
        position={[marker.latitude, marker.longitude]}
        icon={buildClusterIcon(marker, resolveColor(marker.color))}
        opacity={opacity}
        eventHandlers={eventHandlers}
      />
    )
  }
  return (
    <CircleMarker
      center={[marker.latitude, marker.longitude]}
      radius={MAP_POINT_MARKER_SIZE / 2 + 1}
      pathOptions={{
        color: resolveColor('var(--brand-off-white)'),
        weight: 2,
        fillColor: resolveColor(marker.color),
        opacity,
        fillOpacity: opacity,
      }}
      // a click on a point is not a click on the map (which closes a spiderfied cluster)
      bubblingMouseEvents={false}
      eventHandlers={eventHandlers}
    />
  )
}

/**
 * BaseMap's Leaflet engine - the 2D map for machines without a GPU (see BaseMap). Draws
 * `env.mapTileUrl` as tiles, or - an ArcGIS Server MapService (mapTileKind) - as the whole base
 * with the lazy `DynamicMapLayer`; `env.mapEsriDynamicUrl`'s service over the tiles for the 'esri'
 * base layer; then the lines, markers and popup BaseMap was given, all from plain data.
 */
export function LeafletBaseMap({
  center,
  zoom,
  markers,
  lines = [],
  polygons = [],
  fitTo,
  fitMaxZoom,
  dark,
  zoomControl,
  onViewportChange,
  onMapReady,
  onMapClick,
  popup,
  className,
  children,
}: Readonly<LeafletBaseMapProps>) {
  const kind = mapTileKind(env.mapTileUrl)
  const arcGisBase = kind === 'arcgis'
  // Leaflet can't draw vector data - for a vector source it shows OpenStreetMap's own images.
  let tileUrl = env.mapTileUrl
  if (arcGisBase) tileUrl = ''
  else if (kind === 'vector') tileUrl = OSM_RASTER_TILE_URL
  const showEsriLayer = env.mapBaseLayer === 'esri' && Boolean(env.mapEsriDynamicUrl)

  return (
    <LeafletMap
      center={[center.lat, center.lng]}
      zoom={zoom}
      tileUrl={tileUrl}
      attribution={env.mapAttribution}
      dark={dark}
      zoomControl={zoomControl}
      className={className}
    >
      <LeafletViewportBridge
        onViewportChange={onViewportChange}
        onMapReady={onMapReady}
        onMapClick={onMapClick}
      />
      {fitTo && <FitToPlaces places={fitTo} maxZoom={fitMaxZoom} />}
      {arcGisBase && (
        <React.Suspense fallback={null}>
          <EsriDynamicLayerLazy url={env.mapTileUrl} />
        </React.Suspense>
      )}
      {showEsriLayer && (
        <React.Suspense fallback={null}>
          <EsriDynamicLayerLazy url={env.mapEsriDynamicUrl} />
        </React.Suspense>
      )}
      {polygons.map((polygon) => (
        <Polygon
          key={polygon.id}
          positions={polygon.points.map((point) => [point.latitude, point.longitude])}
          pathOptions={{
            color: polygon.color,
            weight: polygon.width ?? 2,
            fillColor: polygon.color,
            fillOpacity: polygon.fillOpacity ?? POLYGON_FILL_OPACITY,
          }}
        />
      ))}
      {lines.map((line) => (
        <Polyline
          key={line.id}
          positions={line.points.map((point) => [point.latitude, point.longitude])}
          pathOptions={{ color: line.color, weight: line.width ?? 3 }}
        />
      ))}
      {markers.map((marker) => (
        <LeafletMarker key={marker.id} marker={marker} />
      ))}
      {popup && (
        <Popup
          position={[popup.latitude, popup.longitude]}
          eventHandlers={{ popupclose: popup.onClose }}
          autoPan
        >
          {popup.content}
        </Popup>
      )}
      {children}
    </LeafletMap>
  )
}
