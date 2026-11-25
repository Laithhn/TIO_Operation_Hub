import { describe, expect, it } from 'vitest'
import { arcgisExportTileUrl, isArcGisMap, mapTileKind, mapTileTemplate } from './mapSource'

describe('mapTileKind', () => {
  it('reads a URL that ends in a MapService as ArcGIS', () => {
    expect(mapTileKind('https://gis.example.ae/arcgis/rest/services/Base/MapServer')).toBe('arcgis')
    expect(mapTileKind('https://gis.example.ae/arcgis/rest/services/Base/MapServer/')).toBe(
      'arcgis',
    )
    expect(
      mapTileKind('https://gis.example.ae/arcgis/rest/services/Base/MapServer?token=abc'),
    ).toBe('arcgis')
    // a same-origin proxy path, any case
    expect(mapTileKind('/gis/arcgis/rest/services/Base/mapserver')).toBe('arcgis')
  })

  it('reads a tile template - an ArcGIS tile cache included - as XYZ', () => {
    expect(mapTileKind('https://tile.openstreetmap.org/{z}/{x}/{y}.png')).toBe('xyz')
    expect(
      mapTileKind('https://gis.example.ae/arcgis/rest/services/Base/MapServer/tile/{z}/{y}/{x}'),
    ).toBe('xyz')
    expect(mapTileKind('https://gis.example.ae/arcgis/rest/services/Base/MapServer/export')).toBe(
      'xyz',
    )
    expect(mapTileKind('')).toBe('xyz')
  })
})

describe('mapTileKind - vector data', () => {
  it('reads a TileJSON address or a .pbf / .mvt template as vector data', () => {
    for (const url of [
      'https://tiles.openfreemap.org/planet',
      'http://maps.site.local:8080/data/uae.json',
      '/tiles/data/uae.json?key=abc',
      'https://tiles.example.ae/uae/{z}/{x}/{y}.pbf',
      'https://tiles.example.ae/uae/{z}/{x}/{y}.mvt?key=abc',
    ]) {
      expect(mapTileKind(url)).toBe('vector')
    }
  })

  it('keeps image templates and ArcGIS addresses raster', () => {
    expect(mapTileKind('https://tile.openstreetmap.org/{z}/{x}/{y}.png')).toBe('xyz')
    expect(mapTileKind('https://gis.example.ae/arcgis/rest/services/Base/ImageServer')).toBe('xyz')
  })
})

describe('arcgisExportTileUrl', () => {
  it("asks a MapService's export endpoint for each tile's Web Mercator box", () => {
    expect(arcgisExportTileUrl('https://gis.example.ae/arcgis/rest/services/Base/MapServer')).toBe(
      'https://gis.example.ae/arcgis/rest/services/Base/MapServer/export?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=256,256&format=png32&transparent=true&f=image',
    )
  })

  it("keeps the service's own query and drops a trailing slash", () => {
    expect(arcgisExportTileUrl('/gis/Base/MapServer/?token=abc')).toBe(
      '/gis/Base/MapServer/export?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=256,256&format=png32&transparent=true&f=image&token=abc',
    )
  })
})

describe('mapTileTemplate', () => {
  it('turns a pasted ArcGIS tile address into its template, level / row / column', () => {
    expect(
      mapTileTemplate(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/12/1753/2676',
      ),
    ).toBe(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    )
    expect(mapTileTemplate(' /gis/Base/mapserver/tile/3/4/5/?token=abc ')).toBe(
      '/gis/Base/mapserver/tile/{z}/{y}/{x}?token=abc',
    )
  })

  it('keeps a template, a MapService root and any other URL as written', () => {
    const urls = [
      'https://gis.example.ae/arcgis/rest/services/Base/MapServer/tile/{z}/{y}/{x}',
      'https://gis.example.ae/arcgis/rest/services/Base/MapServer',
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      '',
    ]
    for (const url of urls) expect(mapTileTemplate(url)).toBe(url)
  })
})

describe('isArcGisMap', () => {
  it('knows an ArcGIS service in any form - root, cached tiles, export, image service', () => {
    const urls = [
      'https://gis.example.ae/arcgis/rest/services/Base/MapServer',
      'https://gis.example.ae/arcgis/rest/services/Base/MapServer/?token=abc',
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      'https://gis.example.ae/arcgis/rest/services/Base/MapServer/export?bbox={bbox-epsg-3857}',
      'https://gis.example.ae/arcgis/rest/services/Photo/ImageServer',
      '/gis/Base/mapserver/tile/{z}/{y}/{x}',
    ]
    for (const url of urls) expect(isArcGisMap(url)).toBe(true)
  })

  it('leaves any other tile server out', () => {
    for (const url of ['https://tile.openstreetmap.org/{z}/{x}/{y}.png', '', 'http://[bad']) {
      expect(isArcGisMap(url)).toBe(false)
    }
  })
})
