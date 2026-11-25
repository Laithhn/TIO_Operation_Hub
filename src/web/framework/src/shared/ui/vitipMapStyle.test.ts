import { describe, expect, it } from 'vitest'
import type { LayerSpecification } from 'maplibre-gl'
import { VITIP_MAP_SOURCE, createVitipStyle } from './vitipMapStyle'

const SOURCE = 'https://tiles.example.ae/planet'
const GLYPHS = 'https://tiles.example.ae/fonts/{fontstack}/{range}.pbf'

const layerIds = (layers: LayerSpecification[]) => layers.map((layer) => layer.id)
const sourceLayers = (layers: LayerSpecification[]) =>
  new Set(layers.map((layer) => ('source-layer' in layer ? layer['source-layer'] : undefined)))

describe('createVitipStyle', () => {
  it('draws only land, water, roads by class and district names - in that order', () => {
    const style = createVitipStyle({ source: SOURCE, glyphs: GLYPHS })

    expect(layerIds(style.layers)).toEqual([
      'land',
      'water',
      'road-path',
      'road-minor-casing',
      'road-secondary-casing',
      'road-primary-casing',
      'road-motorway-casing',
      'road-minor-fill',
      'road-secondary-fill',
      'road-primary-fill',
      'road-motorway-fill',
      'district-label',
    ])
    // nothing from the layers the design leaves out
    expect(sourceLayers(style.layers)).toEqual(
      new Set([undefined, 'water', 'transportation', 'place']),
    )
    expect(style.glyphs).toBe(GLYPHS)
  })

  it('reads a TileJSON address as the source url, and a tile template as its tiles', () => {
    expect(createVitipStyle({ source: SOURCE, glyphs: GLYPHS }).sources[VITIP_MAP_SOURCE]).toEqual({
      type: 'vector',
      url: SOURCE,
    })
    const template = 'https://tiles.example.ae/uae/{z}/{x}/{y}.pbf'
    expect(
      createVitipStyle({ source: template, glyphs: GLYPHS }).sources[VITIP_MAP_SOURCE],
    ).toEqual({ type: 'vector', tiles: [template], maxzoom: 14 })
  })

  it('differs between light and dark in paint only - the same layers, filters and source', () => {
    const light = createVitipStyle({ source: SOURCE, glyphs: GLYPHS })
    const dark = createVitipStyle({ source: SOURCE, glyphs: GLYPHS, dark: true })
    const withoutPaint = (layers: LayerSpecification[]) =>
      layers.map(({ paint: _paint, ...rest }) => rest)

    expect(withoutPaint(dark.layers)).toEqual(withoutPaint(light.layers))
    expect(dark.sources).toEqual(light.sources)
    const landOf = (layers: LayerSpecification[]) =>
      (layers[0] as { paint?: Record<string, unknown> } | undefined)?.paint?.['background-color']
    expect(landOf(light.layers)).toBe('#F7F8F9')
    expect(landOf(dark.layers)).toBe('#0A2547')
  })

  it('names a district in English where the data has it', () => {
    const label = createVitipStyle({ source: SOURCE, glyphs: GLYPHS }).layers.at(-1) as {
      layout: { 'text-field': unknown }
      filter: unknown
    }

    expect(label.layout['text-field']).toEqual([
      'coalesce',
      ['get', 'name:en'],
      ['get', 'name:latin'],
      ['get', 'name'],
    ])
    expect(label.filter).toEqual([
      'in',
      ['get', 'class'],
      ['literal', ['suburb', 'quarter', 'neighbourhood']],
    ])
  })
})
