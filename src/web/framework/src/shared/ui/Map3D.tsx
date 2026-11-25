import * as React from 'react'
import { isWebglSupported } from '@/shared/lib'
import { Spinner } from './Spinner'
import type { Map3DViewProps } from './Map3DView'

// Type-only re-export (erased at compile time) so pages can describe markers without importing
// Map3DView - a value import there would pull maplibre-gl out of its lazy chunk.
export type {
  Map3DMarkerData,
  MapLineData,
  MapPoint,
  MapPolygonData,
  MapViewport,
  MapPopupData,
} from './Map3DView'

const Map3DViewLazy = React.lazy(() => import('./Map3DView'))

// `fallback` is declared on Map3DViewProps (also used as the loading overlay shown until the map
// style/data finish loading, not just while this chunk fetches - see its doc comment). Reused as
// this component's Suspense fallback and its WebGL-unsupported replacement too; still optional -
// a missing "3D" view should never block a page.
export type Map3DProps = Map3DViewProps

/**
 * The MapLibre GL JS map: `widgets/BaseMap`'s engine wherever the machine has a GPU - a flat
 * raster map over the site's tiles, or a tilted camera + `fill-extrusion` building view for the
 * Mapbox demo style (not a true 3D engine). Renders `fallback` instead where there is no hardware
 * WebGL2, so never reach for it directly for a primary map view: `BaseMap` falls back to `Map`
 * (Leaflet) on GPU-less machines, per the Deployment environment hard rule in CLAUDE.md.
 *
 * The actual MapLibre/react-map-gl implementation (`Map3DView`) is loaded via `React.lazy` and is
 * deliberately not exported from shared/ui's barrel, so it code-splits into its own chunk instead
 * of bundling into every page that imports anything else from shared/ui - a GPU-less deployment
 * never downloads it. WebGL is feature-detected before even requesting that chunk.
 */
export function Map3D({ fallback = null, ...props }: Map3DProps) {
  if (!isWebglSupported()) return <>{fallback}</>

  return (
    <React.Suspense fallback={fallback ?? <Spinner />}>
      <Map3DViewLazy {...props} fallback={fallback} />
    </React.Suspense>
  )
}
