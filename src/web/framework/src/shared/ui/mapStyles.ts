import type { RequestTransformFunction, StyleSpecification } from 'maplibre-gl'

/**
 * A CSS filter applied to a Leaflet `<TileLayer>`'s tile images (via the `dark` prop on `Map`,
 * see Map.tsx/Map.css) - ported verbatim from the legacy `Azure.ViTIP.RRM/RRM.Web` app
 * (`proj/contents/mygeoview/index.scss`). It works over the SAME tile source as the light theme
 * (no separate dark tile provider, no extra network dependency) - just a visual filter, so it
 * stays offline-capable per the Deployment environment hard rule in CLAUDE.md.
 */
export const MAP_DARK_TILE_LAYER_CLASS_NAME = 'map-dark-tile-layer'
export const MAP_DARK_OVERLAY_CLASS_NAME = 'map-dark-overlay'
/** The same dark filter on a MapLibre map's canvas - its tiles only (Map.css). */
export const MAP_DARK_CANVAS_CLASS_NAME = 'map-dark-canvas'

/** The one vector source `buildMapboxStyle` adds and every one of its layers draws from. */
const MAPBOX_STREETS_SOURCE = 'mapbox-streets'

/** Fallback face for the label layers - the only font in Mapbox's stack with Arabic coverage. */
const MAPBOX_FALLBACK_FONT = 'Arial Unicode MS Regular'

/** Diameter in px of a single (non-cluster) point marker - the pre-existing dot size. */
export const MAP_POINT_MARKER_SIZE = 16

/**
 * Diameter in px for a marker standing in for `count` points. Banded rather than continuous so a
 * cluster's size reads as a rough order of magnitude instead of jittering by one pixel every time
 * a point drifts in or out of it while panning. Shared by both renderers (MapLibre's DOM marker
 * and Leaflet's divIcon) so a cluster is the same size whichever engine is active.
 */
export function clusterBubbleSize(count: number | undefined): number {
  if (count === undefined) return MAP_POINT_MARKER_SIZE
  if (count < 10) return 30
  if (count < 100) return 38
  if (count < 1000) return 46
  return 54
}

/**
 * Color palette for `buildMapboxStyle` - everything the dark/light 3D-building styles differ on.
 * Building height stops are `[height, color]` pairs fed into a MapLibre `interpolate` expression.
 */
interface MapboxStyleColors {
  background: string
  water: string
  landuse: string
  roadService: string
  roadMinor: string
  roadSecondary: string
  roadPrimary: string
  roadMotorway: string
  buildingHeightStops: Array<[number, string]>
  roadLabelText: string
  neighbourhoodText: string
  cityText: string
  /** Halo color for all label layers - matches the basemap background so text reads cleanly. */
  labelHalo: string
}

/**
 * Shared layer/filter structure behind `createMapboxDarkStyle`/`createMapboxLightStyle` - both are
 * the same Mapbox-Streets-v8-driven style with real building-height 3D extrusion (the "Burj
 * Khalifa" effect), differing only by `colors`. The dark palette is ported layer-for-layer/
 * color-for-color from the legacy `Azure.ViTIP.RRM/RRM.Web` app's `mygeoview/MapView3D.jsx`
 * `DARK_STYLE` constant, with two deliberate deviations from that source to fix real bugs it had:
 * the `glyphs` URL and label `text-field`s (see their own comments below).
 */
function buildMapboxStyle(accessToken: string, colors: MapboxStyleColors): StyleSpecification {
  return {
    version: 8,
    // The legacy `DARK_STYLE` this was ported from omits the `mapbox/` owner segment Mapbox's
    // glyph API actually requires (`/fonts/v1/{owner}/{fontstack}/...`), which 404s every glyph
    // request - a real bug in the source, not something to port verbatim.
    glyphs: `https://api.mapbox.com/fonts/v1/mapbox/{fontstack}/{range}.pbf?access_token=${accessToken}`,
    sources: {
      [MAPBOX_STREETS_SOURCE]: {
        type: 'vector',
        url: `https://api.mapbox.com/v4/mapbox.mapbox-streets-v8.json?access_token=${accessToken}`,
      },
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': colors.background } },
      {
        id: 'water',
        source: MAPBOX_STREETS_SOURCE,
        'source-layer': 'water',
        type: 'fill',
        paint: { 'fill-color': colors.water },
      },
      {
        id: 'waterway',
        source: MAPBOX_STREETS_SOURCE,
        'source-layer': 'waterway',
        type: 'line',
        paint: { 'line-color': colors.water },
      },
      {
        id: 'landuse',
        source: MAPBOX_STREETS_SOURCE,
        'source-layer': 'landuse',
        type: 'fill',
        paint: { 'fill-color': colors.landuse },
      },
      {
        id: 'road-service',
        source: MAPBOX_STREETS_SOURCE,
        'source-layer': 'road',
        filter: ['in', 'class', 'service', 'track'],
        type: 'line',
        paint: { 'line-color': colors.roadService, 'line-width': 0.5 },
      },
      {
        id: 'road-minor',
        source: MAPBOX_STREETS_SOURCE,
        'source-layer': 'road',
        filter: ['in', 'class', 'street', 'street_limited', 'path', 'pedestrian'],
        type: 'line',
        paint: { 'line-color': colors.roadMinor, 'line-width': 1 },
      },
      {
        id: 'road-secondary',
        source: MAPBOX_STREETS_SOURCE,
        'source-layer': 'road',
        filter: ['in', 'class', 'secondary', 'tertiary'],
        type: 'line',
        paint: { 'line-color': colors.roadSecondary, 'line-width': 1.5 },
      },
      {
        id: 'road-primary',
        source: MAPBOX_STREETS_SOURCE,
        'source-layer': 'road',
        filter: ['in', 'class', 'primary'],
        type: 'line',
        paint: { 'line-color': colors.roadPrimary, 'line-width': 2 },
      },
      {
        id: 'road-motorway',
        source: MAPBOX_STREETS_SOURCE,
        'source-layer': 'road',
        filter: ['in', 'class', 'motorway', 'trunk'],
        type: 'line',
        paint: { 'line-color': colors.roadMotorway, 'line-width': 3 },
      },
      {
        id: '3d-buildings',
        source: MAPBOX_STREETS_SOURCE,
        'source-layer': 'building',
        filter: ['==', 'extrude', 'true'],
        type: 'fill-extrusion',
        minzoom: 15,
        paint: {
          'fill-extrusion-color': [
            'interpolate',
            ['linear'],
            ['coalesce', ['get', 'height'], 5],
            ...colors.buildingHeightStops.flat(),
          ],
          'fill-extrusion-height': ['coalesce', ['get', 'height'], 5],
          'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0],
          'fill-extrusion-opacity': 0.85,
        },
      },
      {
        id: 'road-label',
        source: MAPBOX_STREETS_SOURCE,
        'source-layer': 'road',
        type: 'symbol',
        filter: ['has', 'name'],
        layout: {
          'symbol-placement': 'line',
          // `mapbox.mapbox-streets-v8`'s `name` is locale-dependent (Arabic in this region);
          // MapLibre has no RTL text plugin registered, so Arabic glyphs render unshaped/
          // reversed. `name_en` sidesteps that entirely instead of taking on a plugin
          // dependency, falling back to `name` for the rare feature missing it.
          'text-field': ['coalesce', ['get', 'name_en'], ['get', 'name']],
          'text-font': ['DIN Offc Pro Regular', MAPBOX_FALLBACK_FONT],
          'text-size': 10,
          'text-max-angle': 30,
        },
        paint: {
          'text-color': colors.roadLabelText,
          'text-halo-color': colors.labelHalo,
          'text-halo-width': 1,
        },
      },
      {
        id: 'place-neighbourhood',
        source: MAPBOX_STREETS_SOURCE,
        'source-layer': 'place_label',
        filter: ['==', 'type', 'neighbourhood'],
        type: 'symbol',
        layout: {
          'text-field': ['coalesce', ['get', 'name_en'], ['get', 'name']],
          'text-font': ['DIN Offc Pro Regular', MAPBOX_FALLBACK_FONT],
          'text-size': 11,
          'text-transform': 'uppercase',
          'text-letter-spacing': 0.1,
        },
        paint: {
          'text-color': colors.neighbourhoodText,
          'text-halo-color': colors.labelHalo,
          'text-halo-width': 1,
        },
      },
      {
        id: 'place-city',
        source: MAPBOX_STREETS_SOURCE,
        'source-layer': 'place_label',
        filter: ['in', 'type', 'city', 'town', 'village'],
        type: 'symbol',
        layout: {
          'text-field': ['coalesce', ['get', 'name_en'], ['get', 'name']],
          'text-font': ['DIN Offc Pro Medium', MAPBOX_FALLBACK_FONT],
          'text-size': 14,
        },
        paint: {
          'text-color': colors.cityText,
          'text-halo-color': colors.labelHalo,
          'text-halo-width': 1.5,
        },
      },
    ],
  }
}

/**
 * Unlike `Map`'s `dark` CSS-filter approach, neither this nor `createMapboxLightStyle` below is
 * achievable over an offline/self-hosted tile source - the building-height data comes from
 * Mapbox's own hosted vector tileset (`mapbox.mapbox-streets-v8`), so both require a real Mapbox
 * access token and internet access. Only offer these where both are actually available (e.g. a
 * sales demo, not a dark site) - see the Maps & real-time data section in CLAUDE.md. Returns
 * `null` if no token is configured so callers can fall back to the offline-safe raster style
 * instead of rendering a broken map.
 */
export function createMapboxDarkStyle(accessToken: string): StyleSpecification | null {
  if (!accessToken) return null

  return buildMapboxStyle(accessToken, {
    background: '#0a1929',
    water: '#0d2d4a',
    landuse: '#0c1f35',
    roadService: '#162e48',
    roadMinor: '#1a3a58',
    roadSecondary: '#1e4060',
    roadPrimary: '#234a70',
    roadMotorway: '#2a5a80',
    buildingHeightStops: [
      [0, '#2a3a4a'],
      [20, '#3a5068'],
      [60, '#506878'],
      [120, '#708898'],
      [250, '#8898a8'],
      [400, '#a0b0be'],
    ],
    roadLabelText: '#8dafc8',
    neighbourhoodText: '#6a8fa8',
    cityText: '#a0c0d8',
    labelHalo: '#0a1929',
  })
}

/**
 * Light-theme counterpart to `createMapboxDarkStyle` - same Mapbox-Streets-v8 source, same
 * building-height 3D extrusion, same layer/filter structure, only the palette differs. There is
 * no legacy source to port this from (the `RRM.Web` app this was ported from only ever had a dark
 * 3D style) - colors here are a fresh light basemap palette, tuned so the extruded buildings stay
 * readable against a light background (a straight color inversion of the dark ramp desaturates
 * into near-white at low zoom, which loses the height gradient entirely).
 */
export function createMapboxLightStyle(accessToken: string): StyleSpecification | null {
  if (!accessToken) return null

  return buildMapboxStyle(accessToken, {
    background: '#eef2f5',
    water: '#bcd8ec',
    landuse: '#e2e7ea',
    roadService: '#c9d3da',
    roadMinor: '#b7c3cc',
    roadSecondary: '#9fb0bb',
    roadPrimary: '#7f96a5',
    roadMotorway: '#5c7d92',
    buildingHeightStops: [
      [0, '#c7d2d9'],
      [20, '#aebdc7'],
      [60, '#94a7b4'],
      [120, '#7891a1'],
      [250, '#5f7c8f'],
      [400, '#46687d'],
    ],
    roadLabelText: '#3c5568',
    neighbourhoodText: '#345067',
    cityText: '#1f3a4d',
    labelHalo: '#eef2f5',
  })
}

/**
 * Ported verbatim from the legacy app's `transformRequest` (`MapView3D.jsx:274-285`). Two
 * separate fixes, both required:
 * 1. The `mapbox.mapbox-streets-v8.json` TileJSON response resolves actual tile URLs against
 *    legacy sharded subdomains (`a.tiles.mapbox.com`/`b.tiles.mapbox.com`, a pre-HTTP/2 CDN
 *    pattern) - those don't send CORS headers for arbitrary origins and get blocked by the
 *    browser, so they're rewritten to `api.mapbox.com` (which does).
 * 2. MapLibre's style resolver makes internal tile/glyph/sprite sub-requests that don't always
 *    carry the access token forward, so any `api.mapbox.com` request still missing one gets it
 *    appended.
 */
export function createMapboxTransformRequest(accessToken: string): RequestTransformFunction {
  return (url) => {
    let transformedUrl = url
    if (transformedUrl.includes('tiles.mapbox.com')) {
      transformedUrl = transformedUrl.replace('http://', 'https://')
      transformedUrl = transformedUrl.replace(/([ab])\.tiles\.mapbox\.com/, 'api.mapbox.com')
    }
    if (
      transformedUrl.startsWith('https://api.mapbox.com') &&
      !transformedUrl.includes('access_token')
    ) {
      const connector = transformedUrl.includes('?') ? '&' : '?'
      transformedUrl = `${transformedUrl}${connector}access_token=${accessToken}`
    }
    return { url: transformedUrl }
  }
}

/** OpenStreetMap's land colour - a raster style's ground until its tiles arrive, so the empty
 * map reads as land in either theme (the dark filter on the canvas turns it into the dark map's
 * land, as it does the tiles). A map colour, not a UI one, so not a theme token. */
export const RASTER_LAND_COLOUR = '#f2efe9'

/** Id of the background under a raster style's layers (seen only until the tiles arrive). */
export const RASTER_BACKGROUND_LAYER = 'raster-background'
/** Source / layer id of a raster style's `index`-th tile layer, bottom (0) to top. */
export const rasterLayerId = (index: number) => `raster-${String(index)}`

export interface RasterStyleOptions {
  /** Tile templates, drawn bottom to top: the base map, then any service laid over it. */
  tiles: readonly string[]
  attribution?: string
  /** A concrete colour (not a `var()`) under the tiles, seen until they arrive; the map's land
   * colour by default. */
  background?: string
}

/**
 * A plain raster style for MapLibre over the site's own tiles (`env.mapTileUrl`, or an ArcGIS
 * service's export tiles) - offline-capable, no vector data or glyphs. 256px tiles, as every XYZ
 * and ArcGIS server serves. The dark theme isn't part of the style: it is the same CSS filter
 * Leaflet uses, on the map's canvas (`MAP_DARK_CANVAS_CLASS_NAME`), so a theme switch never
 * reloads a tile.
 */
export function createRasterStyle({
  tiles,
  attribution,
  background = RASTER_LAND_COLOUR,
}: RasterStyleOptions): StyleSpecification {
  const sources: StyleSpecification['sources'] = {}
  tiles.forEach((url, index) => {
    sources[rasterLayerId(index)] = {
      type: 'raster',
      tiles: [url],
      tileSize: 256,
      maxzoom: 20,
      ...(index === 0 && attribution ? { attribution } : {}),
    }
  })
  return {
    version: 8,
    sources,
    layers: [
      {
        id: RASTER_BACKGROUND_LAYER,
        type: 'background',
        paint: { 'background-color': background },
      },
      ...tiles.map((_, index) => ({
        id: rasterLayerId(index),
        type: 'raster' as const,
        source: rasterLayerId(index),
      })),
    ],
  }
}

/** Diameter in px of a marker with text inside (a numbered stop). */
export const MAP_LABELLED_MARKER_SIZE = 28

/** What a labelled marker's look depends on - the fields of `Map3DMarkerData` it reads. */
export interface LabelledMarkerLook {
  color: string
  hollow?: boolean
  textColor?: string
}

/**
 * The look of a marker with text inside, shared by both engines (MapLibre's DOM marker, Leaflet's
 * divIcon) so it is the same whichever draws it: a filled disc in the marker's colour, or - hollow
 * - a card-coloured disc ringed in it. Inline style, so a `var()` colour resolves.
 */
export function labelledMarkerStyle({
  color,
  hollow = false,
  textColor,
}: LabelledMarkerLook): Partial<CSSStyleDeclaration> {
  const size = `${String(MAP_LABELLED_MARKER_SIZE)}px`
  return {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: size,
    height: size,
    borderRadius: '50%',
    border: `2px solid ${color}`,
    background: hollow ? 'var(--card)' : color,
    color: textColor ?? (hollow ? 'var(--foreground)' : 'var(--brand-off-white)'),
    fontSize: 'var(--type-xs)', // caption step of the type scale (theme.css)
    fontWeight: '600',
    lineHeight: '1',
  }
}

/** Size in px of a marker drawn as an icon (a device's type). */
export const MAP_ICON_MARKER_SIZE = 48

/**
 * A marker drawn as an icon, shared by both engines (MapLibre's DOM marker, Leaflet's divIcon):
 * the icon (`icon`, an SVG address used as a mask, so any single-colour glyph works) in off-white
 * with a shadow that keeps it readable on any tile, and a square in the marker's colour (its
 * status) at its bottom end. Built as DOM so Leaflet can take it as is.
 */
export function buildIconMarkerElement({
  icon,
  color,
  label,
}: {
  icon: string
  color: string
  label?: string
}): HTMLElement {
  const size = `${String(MAP_ICON_MARKER_SIZE)}px`
  const root = document.createElement('span')
  root.setAttribute('role', 'img')
  if (label) {
    root.setAttribute('aria-label', label)
    root.title = label
  }
  Object.assign(root.style, { position: 'relative', display: 'block', width: size, height: size })

  const mask = `url("${icon}")`
  const glyph = document.createElement('span')
  glyph.setAttribute('aria-hidden', 'true')
  Object.assign(glyph.style, {
    position: 'absolute',
    inset: '0',
    background: 'var(--brand-off-white)',
    maskImage: mask,
    webkitMaskImage: mask,
    maskSize: 'contain',
    webkitMaskSize: 'contain',
    maskRepeat: 'no-repeat',
    webkitMaskRepeat: 'no-repeat',
    maskPosition: 'center',
    webkitMaskPosition: 'center',
    filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.7))',
  })

  const badge = document.createElement('span')
  badge.setAttribute('aria-hidden', 'true')
  Object.assign(badge.style, {
    position: 'absolute',
    insetInlineEnd: '-2px',
    bottom: '-2px',
    width: '12px',
    height: '12px',
    background: color,
    border: '2px solid var(--brand-off-white)',
  })

  root.append(glyph, badge)
  return root
}
