/**
 * What a map URL (`env.mapTileUrl`, `MAP_TILE_URL`) names, so one setting drives every map:
 *
 * - `vector` - OpenStreetMap vector data in the OpenMapTiles layout, which MapLibre draws in the
 *   VITIP style (`createVitipStyle`): a TileJSON address (`https://tiles.openfreemap.org/planet`,
 *   a tileserver-gl `…/data/uae.json`) or a `.pbf` / `.mvt` tile template.
 * - `arcgis` - an ArcGIS Server MapService, e.g. `https://gis.example.ae/arcgis/rest/services/
 *   Base/MapServer` (the URL ends in `/MapServer`, optionally with a slash or a query). It is the
 *   whole base map - no tile layer under it: an Esri dynamic layer on Leaflet, its export tiles
 *   (`arcgisExportTileUrl`) on MapLibre.
 * - `xyz` - raster tiles: an image template such as `https://tiles.example.ae/{z}/{x}/{y}.png`.
 *   An ArcGIS tile cache addressed as a template (`…/MapServer/tile/{z}/{y}/{x}`) is one too.
 *
 * A raster source always has `{z}` in it, so an address without one that isn't ArcGIS can only
 * be a TileJSON - read as vector data.
 */
export type MapTileKind = 'xyz' | 'arcgis' | 'vector'

/** A path that ends in a MapService's root: `/MapServer`, with or without a trailing slash. */
const MAP_SERVICE_PATH = /\/MapServer\/?$/i
/** A vector tile template's tile: `…/{z}/{x}/{y}.pbf` or `.mvt`. */
const VECTOR_TILE = /\.(pbf|mvt)(\?|$)/i

/** OpenStreetMap's own raster tiles - what the Leaflet engine (no GPU) draws for a vector source,
 * which only MapLibre can draw. Online-only: a dark site points `MAP_TILE_URL` at its own tiles. */
export const OSM_RASTER_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

export function mapTileKind(url: string): MapTileKind {
  if (url.trim() === '') return 'xyz'
  if (url.includes('{z}')) return VECTOR_TILE.test(url) ? 'vector' : 'xyz'
  try {
    // a base for relative URLs (a same-origin proxy path); the query never counts
    const { pathname } = new URL(url, 'http://localhost')
    if (MAP_SERVICE_PATH.test(pathname)) return 'arcgis'
  } catch {
    return 'xyz'
  }
  return isArcGisMap(url) ? 'xyz' : 'vector'
}

/** What the export asks a MapService for: one 256px Web Mercator tile per request, transparent
 * where the service draws nothing (so a service drawn over a base map shows the base through). */
const EXPORT_TILE_QUERY =
  'bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=256,256&format=png32&transparent=true&f=image'

/**
 * An ArcGIS MapService as a raster tile template, for an engine that draws only tiles (MapLibre):
 * its `export` endpoint asked for each tile's Web Mercator box, which the server renders in Web
 * Mercator whatever the service's own projection - the same reprojection Leaflet's dynamic layer
 * gets. `{bbox-epsg-3857}` is MapLibre's placeholder for the tile's box. The service URL's own
 * query (a `token`) is kept.
 */
export function arcgisExportTileUrl(serviceUrl: string): string {
  const [path = '', query] = serviceUrl.split('?')
  const exportPath = `${path.replace(/\/+$/, '')}/export`
  const ownQuery = query ? `&${query}` : ''
  return `${exportPath}?${EXPORT_TILE_QUERY}${ownQuery}`
}

/** A cached MapService's tile address with real numbers in it - `…/MapServer/tile/12/1753/2676` -
 * the shape an address copied from a browser or ArcGIS's own viewer has. */
const ARCGIS_TILE_ADDRESS = /(\/MapServer\/tile)\/\d+\/\d+\/\d+\/?$/i

/**
 * The map URL as the engines need it: an ArcGIS cached tile address pasted with real numbers
 * (`…/MapServer/tile/12/1753/2676`, one tile) becomes its template, `…/MapServer/tile/{z}/{y}/{x}`
 * - ArcGIS's order is level / row / column, so y before x. Any other URL is kept as written, so a
 * template, a MapService root or a tile server's own address all pass through. The query (a
 * `token`) is kept.
 */
export function mapTileTemplate(url: string): string {
  const [path = '', query] = url.trim().split('?')
  if (!ARCGIS_TILE_ADDRESS.test(path)) return url.trim()
  const template = path.replace(ARCGIS_TILE_ADDRESS, '$1/{z}/{y}/{x}')
  return query ? `${template}?${query}` : template
}

/** Any address under an ArcGIS Server map or image service - its root, its tiles or its export. */
const ARCGIS_SERVICE_PATH = /\/(MapServer|ImageServer)(\/|$)/i

/**
 * Whether the map URL is an ArcGIS service in any form - a MapService root, its cached tiles
 * (`…/MapServer/tile/{z}/{y}/{x}`) or its export. Its colours are the server's own design (a
 * customer's GIS, satellite imagery), so the dark theme leaves it as served on both engines.
 */
export function isArcGisMap(url: string): boolean {
  try {
    // a base for relative URLs (a same-origin proxy path); the query never counts
    const { pathname } = new URL(url.replace(/\{[a-z]+\}/gi, '0'), 'http://localhost')
    return ARCGIS_SERVICE_PATH.test(pathname)
  } catch {
    return false
  }
}
