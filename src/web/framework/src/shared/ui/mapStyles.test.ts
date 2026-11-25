import { describe, expect, it } from 'vitest'
import {
  buildIconMarkerElement,
  clusterBubbleSize,
  createMapboxDarkStyle,
  createMapboxLightStyle,
  createMapboxTransformRequest,
  createRasterStyle,
  labelledMarkerStyle,
  MAP_LABELLED_MARKER_SIZE,
  RASTER_LAND_COLOUR,
  MAP_POINT_MARKER_SIZE,
  RASTER_BACKGROUND_LAYER,
  rasterLayerId,
} from './mapStyles'

describe('createMapboxDarkStyle / createMapboxLightStyle', () => {
  it('return null without an access token so callers can show a fallback', () => {
    expect(createMapboxDarkStyle('')).toBeNull()
    expect(createMapboxLightStyle('')).toBeNull()
  })

  it('embed the token in the glyph and tileset URLs', () => {
    for (const style of [createMapboxDarkStyle('tok-123'), createMapboxLightStyle('tok-123')]) {
      expect(style).not.toBeNull()
      expect(style!.glyphs).toContain('access_token=tok-123')
      // owner segment required by Mapbox's glyph API (a real bug in the legacy source)
      expect(style!.glyphs).toContain('/fonts/v1/mapbox/')
      const source = style!.sources['mapbox-streets'] as { url: string }
      expect(source.url).toContain('access_token=tok-123')
      expect(style!.layers.length).toBeGreaterThan(5)
    }
  })

  it('differ only by palette, not structure', () => {
    const dark = createMapboxDarkStyle('tok')!
    const light = createMapboxLightStyle('tok')!
    expect(dark.layers.map((layer) => layer.id)).toEqual(light.layers.map((layer) => layer.id))
  })
})

describe('createMapboxTransformRequest', () => {
  const transform = createMapboxTransformRequest('tok-123')
  // The transform is synchronous in practice - narrow the RequestParameters |
  // Promise<RequestParameters> union the maplibre type allows.
  const transformUrl = (url: string) => (transform(url) as { url: string }).url

  it('rewrites legacy sharded tile subdomains to api.mapbox.com over https', () => {
    expect(transformUrl('http://a.tiles.mapbox.com/v4/tile.mvt')).toBe(
      'https://api.mapbox.com/v4/tile.mvt?access_token=tok-123',
    )
  })

  it('appends the token to api.mapbox.com requests missing one', () => {
    expect(transformUrl('https://api.mapbox.com/fonts/v1/x.pbf?range=0-255')).toBe(
      'https://api.mapbox.com/fonts/v1/x.pbf?range=0-255&access_token=tok-123',
    )
  })

  it('leaves requests that already carry a token untouched', () => {
    const url = 'https://api.mapbox.com/v4/tiles.json?access_token=tok-123'
    expect(transformUrl(url)).toBe(url)
  })

  it('leaves non-Mapbox URLs untouched', () => {
    const url = 'https://tiles.example.test/1/2/3.png'
    expect(transformUrl(url)).toBe(url)
  })
})

describe('clusterBubbleSize', () => {
  it('returns the plain point marker size for a non-cluster (undefined count)', () => {
    expect(clusterBubbleSize(undefined)).toBe(MAP_POINT_MARKER_SIZE)
  })

  it('bands the size by order of magnitude instead of scaling continuously', () => {
    expect(clusterBubbleSize(3)).toBe(30)
    expect(clusterBubbleSize(9)).toBe(30)
    expect(clusterBubbleSize(10)).toBe(38)
    expect(clusterBubbleSize(99)).toBe(38)
    expect(clusterBubbleSize(100)).toBe(46)
    expect(clusterBubbleSize(999)).toBe(46)
    expect(clusterBubbleSize(1000)).toBe(54)
  })

  it('never shrinks as count grows within the same band', () => {
    expect(clusterBubbleSize(1)).toBeLessThanOrEqual(clusterBubbleSize(50))
    expect(clusterBubbleSize(50)).toBeLessThanOrEqual(clusterBubbleSize(500))
    expect(clusterBubbleSize(500)).toBeLessThanOrEqual(clusterBubbleSize(5000))
  })
})

describe('createRasterStyle', () => {
  const TILES = 'https://tiles.example.ae/{z}/{x}/{y}.png'
  const SERVICE = 'https://gis.example.ae/MapServer/export?bbox={bbox-epsg-3857}&f=image'

  it('draws the tiles as 256px raster layers over a background, bottom to top', () => {
    const style = createRasterStyle({
      tiles: [TILES, SERVICE],
      attribution: '© OSM',
      background: '#001e46',
    })

    expect(style.sources[rasterLayerId(0)]).toEqual({
      type: 'raster',
      tiles: [TILES],
      tileSize: 256,
      maxzoom: 20,
      attribution: '© OSM',
    })
    expect(style.sources[rasterLayerId(1)]).toMatchObject({ tiles: [SERVICE] })
    expect(style.layers.map((layer) => layer.id)).toEqual([
      RASTER_BACKGROUND_LAYER,
      rasterLayerId(0),
      rasterLayerId(1),
    ])
  })

  it('has no theme in it - the dark filter is CSS on the canvas, so a theme switch keeps the tiles', () => {
    const style = createRasterStyle({ tiles: [TILES], background: '#001e46' })

    expect((style.sources[rasterLayerId(0)] as { tiles: string[] }).tiles).toEqual([TILES])
    expect(
      style.layers.every((layer) => !('paint' in layer) || layer.id === RASTER_BACKGROUND_LAYER),
    ).toBe(true)
  })
})

describe('labelledMarkerStyle', () => {
  it('fills a disc in the marker colour, off-white text by default', () => {
    const style = labelledMarkerStyle({ color: 'teal' })

    expect(style).toMatchObject({
      width: `${String(MAP_LABELLED_MARKER_SIZE)}px`,
      background: 'teal',
      border: '2px solid teal',
      color: 'var(--brand-off-white)',
    })
  })

  it('rings a card-coloured disc when hollow, foreground text by default', () => {
    expect(labelledMarkerStyle({ color: 'teal', hollow: true })).toMatchObject({
      background: 'var(--card)',
      border: '2px solid teal',
      color: 'var(--foreground)',
    })
  })

  it('takes a text colour of its own', () => {
    expect(labelledMarkerStyle({ color: 'teal', textColor: 'black' }).color).toBe('black')
  })
})

describe('createRasterStyle ground', () => {
  it("lies on the map's land colour until the tiles arrive, unless given one", () => {
    const paintOf = (style: ReturnType<typeof createRasterStyle>) =>
      (style.layers[0] as { paint?: Record<string, unknown> } | undefined)?.paint?.[
        'background-color'
      ]

    expect(paintOf(createRasterStyle({ tiles: ['t'] }))).toBe(RASTER_LAND_COLOUR)
    expect(paintOf(createRasterStyle({ tiles: ['t'], background: '#000' }))).toBe('#000')
  })
})

describe('buildIconMarkerElement', () => {
  it('draws the icon as a mask, named for screen readers, with its colour as a square', () => {
    const marker = buildIconMarkerElement({
      icon: '/pole.svg',
      color: 'rgb(26, 158, 116)',
      label: 'PS-1 · OK',
    })

    expect(marker.getAttribute('role')).toBe('img')
    expect(marker.getAttribute('aria-label')).toBe('PS-1 · OK')
    const [glyph, badge] = Array.from(marker.children) as HTMLElement[]
    expect(glyph.style.maskImage).toContain('/pole.svg')
    expect(badge.style.background).toBe('rgb(26, 158, 116)')
  })
})
