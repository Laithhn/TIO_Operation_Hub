import * as React from 'react'
import L from 'leaflet'
import { MapContainer, TileLayer } from 'react-leaflet'
import type { LatLngExpression, TileLayer as LeafletTileLayer } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './Map.css'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import { cn } from '@/shared/lib'
import { MAP_DARK_OVERLAY_CLASS_NAME, MAP_DARK_TILE_LAYER_CLASS_NAME } from './mapStyles'

// react-leaflet's default marker icon resolves its image URLs relative to Leaflet's own CSS/JS
// location, which breaks under any bundler (Vite included) - every consumer needs this fix once,
// so it lives here rather than being rediscovered per feature. Re-points the default icon at the
// bundler-resolved asset URLs instead of Leaflet's own (broken) relative paths.
//
// Deliberately NOT run as a module-level side effect: a statement at module scope here would
// force every bundler to assume this whole module (and therefore leaflet/react-leaflet) must be
// evaluated wherever shared/ui's barrel is reachable, even on pages that never render <LeafletMap> -
// defeating the code-splitting this component otherwise gets for free. Running it lazily, inside
// the component, keeps the module side-effect-free so it tree-shakes out entirely when unused.
let didFixDefaultIcon = false
function fixDefaultIconUrls() {
  if (didFixDefaultIcon) return
  didFixDefaultIcon = true
  delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
  })
}

export interface LeafletMapProps {
  center: LatLngExpression
  zoom: number
  /** No built-in default - see `env.mapTileUrl` for the dev-only OSM fallback. Every real
   * deployment must point this at a self-hosted/offline tile source (dark sites have no
   * internet - see the Deployment environment hard rule in CLAUDE.md). Empty: no tile layer at
   * all - the caller draws its own base layer as a child (BaseMap's ArcGIS MapService). */
  tileUrl: string
  attribution: string
  /** Applies a CSS filter over the same tile source to render it dark-themed - no separate dark
   * tile provider, so it stays offline-capable. Ported from the legacy RRM.Web app, see
   * mapStyles.ts. */
  dark?: boolean
  /** Leaflet's own +/- buttons; false when the page draws its own (a map workspace). */
  zoomControl?: boolean
  className?: string
  children?: React.ReactNode
}

/**
 * Generic 2D map primitive (Leaflet - DOM/Canvas-based, no GPU dependency, safe on the
 * mission-critical path per the Deployment environment hard rule in CLAUDE.md). Compose markers,
 * popups, polygons, and clustering as children using react-leaflet's own primitives (`Marker`,
 * `Popup`, `Polygon`, ...) rather than this wrapper reinventing them - keep this component to map
 * mechanics only, see the Maps & real-time data section in CLAUDE.md for the full rationale.
 *
 * Named `LeafletMap`, not `Map` (SonarQube typescript:S2137 - a component named `Map` shadows the
 * built-in `Map` constructor for every file that imports it alongside JS's `Map`, a real footgun,
 * not just a lint nit).
 */
export function LeafletMap({
  center,
  zoom,
  tileUrl,
  attribution,
  dark = false,
  zoomControl = true,
  className,
  children,
}: Readonly<LeafletMapProps>) {
  fixDefaultIconUrls()

  // Leaflet reads a tile layer's `className` once, when it creates the layer's container, and
  // react-leaflet doesn't pass later changes on - so a theme switch left the tiles in the old
  // theme until a reload. Toggle the class on the live container instead: no new layer, no
  // re-fetched tiles, the view and the markers stay as they are.
  const tileLayerRef = React.useRef<LeafletTileLayer | null>(null)
  React.useEffect(() => {
    tileLayerRef.current?.getContainer()?.classList.toggle(MAP_DARK_TILE_LAYER_CLASS_NAME, dark)
  }, [dark])

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      zoomControl={zoomControl}
      className={cn('h-full w-full', className)}
    >
      {tileUrl && (
        <TileLayer
          ref={tileLayerRef}
          url={tileUrl}
          attribution={attribution}
          className={dark ? MAP_DARK_TILE_LAYER_CLASS_NAME : undefined}
        />
      )}
      {children}
      {dark && <div className={MAP_DARK_OVERLAY_CLASS_NAME} />}
    </MapContainer>
  )
}
