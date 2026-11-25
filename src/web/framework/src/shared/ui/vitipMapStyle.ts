import type {
  DataDrivenPropertyValueSpecification,
  ExpressionSpecification,
  LayerSpecification,
  StyleSpecification,
} from 'maplibre-gl'

/**
 * The VITIP map: OpenStreetMap vector data (the OpenMapTiles layout) drawn with only what an
 * operator needs - land, water, roads by class and district names - after the RRM monitoring
 * map design (the "RRM monitoring assets" mockup: its `--map-*`, `--mw` / `--tr` and `--dl`
 * colours). No buildings, land use, parks, street names, shops, house numbers or boundaries.
 *
 * Map colours, not UI ones: they come from the design's map palette, so they are not theme
 * tokens; each theme has its own set rather than a filter over the light one.
 */
interface VitipMapPalette {
  land: string
  water: string
  /** Paths, tracks and service roads - thin and dashed. */
  path: string
  minor: string
  minorCasing: string
  secondary: string
  secondaryCasing: string
  primary: string
  primaryCasing: string
  /** Motorways and trunk roads. */
  motorway: string
  motorwayCasing: string
  label: string
  labelHalo: string
}

const LIGHT: VitipMapPalette = {
  land: '#F7F8F9',
  water: '#D3DFEA',
  path: '#D3D8DC',
  minor: '#FFFFFF',
  minorCasing: '#D3D8DC',
  secondary: '#FFFFFF',
  secondaryCasing: '#B9C2C9',
  primary: '#FCEBC0',
  primaryCasing: '#D9C79E',
  motorway: '#F6D27E',
  motorwayCasing: '#DDB35C',
  label: '#647078',
  labelHalo: '#F7F8F9',
}

const DARK: VitipMapPalette = {
  land: '#0A2547',
  water: '#00122B',
  path: '#183A64',
  minor: '#1F4675',
  minorCasing: '#0A2547',
  secondary: '#2E5F92',
  secondaryCasing: '#0A2547',
  primary: '#2E5F92',
  primaryCasing: '#0A2547',
  motorway: '#3E73AA',
  motorwayCasing: '#0A2547',
  label: '#A4ABB0',
  labelHalo: '#0A2547',
}

/** The vector source every layer reads (OpenMapTiles layout). */
export const VITIP_MAP_SOURCE = 'openmaptiles'
/** The labels' font - one the glyph server (OpenFreeMap, tileserver-gl) ships. */
const LABEL_FONT = ['Noto Sans Bold']

/** [zoom, width px] stops, MapLibre zoom levels. */
type WidthStops = ReadonlyArray<readonly [number, number]>

function widthByZoom(stops: WidthStops, extra = 0): ExpressionSpecification {
  return [
    'interpolate',
    ['exponential', 1.4],
    ['zoom'],
    ...stops.flatMap(([zoom, width]) => [zoom, width + extra]),
  ] as ExpressionSpecification
}

const classIn = (classes: readonly string[]): ExpressionSpecification => [
  'in',
  ['get', 'class'],
  ['literal', [...classes]],
]

interface RoadClass {
  id: string
  classes: readonly string[]
  minzoom: number
  widths: WidthStops
  color: keyof VitipMapPalette
  casing: keyof VitipMapPalette
}

/** Road classes, minor to major - drawn in this order, so a major road crosses over a minor one. */
const ROADS: readonly RoadClass[] = [
  {
    id: 'minor',
    classes: ['minor', 'tertiary'],
    minzoom: 11,
    widths: [
      [11, 0.5],
      [13, 1],
      [15, 3],
      [17, 6],
      [19, 10],
    ],
    color: 'minor',
    casing: 'minorCasing',
  },
  {
    id: 'secondary',
    classes: ['secondary'],
    minzoom: 9,
    widths: [
      [9, 0.5],
      [12, 1.2],
      [14, 3],
      [16, 6],
      [19, 13],
    ],
    color: 'secondary',
    casing: 'secondaryCasing',
  },
  {
    id: 'primary',
    classes: ['primary'],
    minzoom: 7,
    widths: [
      [7, 0.5],
      [11, 1.5],
      [13, 3],
      [16, 8],
      [19, 15],
    ],
    color: 'primary',
    casing: 'primaryCasing',
  },
  {
    id: 'motorway',
    classes: ['motorway', 'trunk'],
    minzoom: 5,
    widths: [
      [5, 0.5],
      [10, 2],
      [13, 4],
      [16, 10],
      [19, 18],
    ],
    color: 'motorway',
    casing: 'motorwayCasing',
  },
]

/** The casing's extra width over its road (px). */
const CASING_EXTRA = 1.5

function roadLayers(palette: VitipMapPalette): LayerSpecification[] {
  const line = (road: RoadClass, part: 'casing' | 'fill'): LayerSpecification => ({
    id: `road-${road.id}-${part}`,
    type: 'line',
    source: VITIP_MAP_SOURCE,
    'source-layer': 'transportation',
    minzoom: road.minzoom,
    filter: classIn(road.classes),
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': palette[part === 'casing' ? road.casing : road.color],
      'line-width': widthByZoom(road.widths, part === 'casing' ? CASING_EXTRA : 0),
    },
  })
  // Every casing first, then every road, so crossings join cleanly.
  return [...ROADS.map((road) => line(road, 'casing')), ...ROADS.map((road) => line(road, 'fill'))]
}

/** A district's name, in English where the data has it (Arabic labels need MapLibre's RTL text
 * plugin - a later step). */
const LABEL_TEXT: DataDrivenPropertyValueSpecification<string> = [
  'coalesce',
  ['get', 'name:en'],
  ['get', 'name:latin'],
  ['get', 'name'],
]

export interface VitipMapStyleOptions {
  /** The vector data: a TileJSON address, or a `.pbf` / `.mvt` tile template. */
  source: string
  /** The label fonts: a `{fontstack}` / `{range}` glyph template. */
  glyphs: string
  dark?: boolean
}

/**
 * The VITIP map style over OpenStreetMap vector data. Light and dark share every layer and
 * differ only in paint, so a theme switch is a style diff - the map, its view and its markers stay.
 */
export function createVitipStyle({
  source,
  glyphs,
  dark = false,
}: VitipMapStyleOptions): StyleSpecification {
  const palette = dark ? DARK : LIGHT
  return {
    version: 8,
    glyphs,
    sources: {
      [VITIP_MAP_SOURCE]: source.includes('{z}')
        ? { type: 'vector', tiles: [source], maxzoom: 14 }
        : { type: 'vector', url: source },
    },
    layers: [
      { id: 'land', type: 'background', paint: { 'background-color': palette.land } },
      {
        id: 'water',
        type: 'fill',
        source: VITIP_MAP_SOURCE,
        'source-layer': 'water',
        paint: { 'fill-color': palette.water },
      },
      {
        id: 'road-path',
        type: 'line',
        source: VITIP_MAP_SOURCE,
        'source-layer': 'transportation',
        minzoom: 13,
        filter: classIn(['path', 'track', 'service']),
        paint: {
          'line-color': palette.path,
          'line-width': widthByZoom([
            [13, 0.6],
            [16, 1.2],
            [19, 2.5],
          ]),
          'line-dasharray': [3, 2],
        },
      },
      ...roadLayers(palette),
      {
        id: 'district-label',
        type: 'symbol',
        source: VITIP_MAP_SOURCE,
        'source-layer': 'place',
        minzoom: 10,
        filter: classIn(['suburb', 'quarter', 'neighbourhood']),
        layout: {
          'text-field': LABEL_TEXT,
          'text-font': LABEL_FONT,
          'text-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            10,
            11,
            14,
            14,
          ] as ExpressionSpecification,
          'text-max-width': 8,
          'text-padding': 4,
        },
        paint: {
          'text-color': palette.label,
          'text-halo-color': palette.labelHalo,
          'text-halo-width': 1.5,
        },
      },
    ],
  }
}
