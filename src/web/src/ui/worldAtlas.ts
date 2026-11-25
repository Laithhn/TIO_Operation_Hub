// Country shapes from the bundled Natural Earth atlas (public domain), loaded lazily in their own chunk. Shared by the client map.
import { geoArea, geoCentroid } from 'd3-geo';
import { feature } from 'topojson-client';

export type CountryShape = GeoJSON.Feature<GeoJSON.Geometry, { name: string }>;
export type LatLng = { latitude: number; longitude: number };

let atlas: Promise<CountryShape[]> | null = null;
export const loadAtlas = () => atlas ??= import('world-atlas/countries-50m.json').then(m => {
  const t = (m as { default?: unknown }).default ?? m;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (feature(t as any, (t as any).objects.countries) as unknown as { features: CountryShape[] }).features;
});

/** The country's largest polygon (keeps overseas territories from pulling its centre into the sea). */
export function largestPolygon(f: CountryShape): GeoJSON.Polygon | null {
  const g = f.geometry;
  if (g.type === 'Polygon') return g;
  if (g.type !== 'MultiPolygon') return null;
  return g.coordinates.map(c => ({ type: 'Polygon', coordinates: c }) as GeoJSON.Polygon).reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a));
}

/** Where a country's marker sits: the centroid of its largest polygon. */
export function anchorOf(f: CountryShape): LatLng {
  const poly = largestPolygon(f);
  const [longitude, latitude] = geoCentroid((poly ?? f.geometry) as never);
  return { latitude, longitude };
}

/** The outer rings of every polygon of a country, as map points. */
export function outerRings(f: CountryShape): LatLng[][] {
  const g = f.geometry;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  return polys.map(p => (p[0] ?? []).map(([longitude, latitude]) => ({ latitude, longitude })));
}

/** The two corners of the box around a country's largest polygon (what the map fits to when the country is selected). */
export function boundsOf(f: CountryShape): LatLng[] {
  const ring = largestPolygon(f)?.coordinates[0] ?? [];
  if (ring.length === 0) return [];
  const lats = ring.map(p => p[1]), lngs = ring.map(p => p[0]);
  return [{ latitude: Math.min(...lats), longitude: Math.min(...lngs) }, { latitude: Math.max(...lats), longitude: Math.max(...lngs) }];
}
