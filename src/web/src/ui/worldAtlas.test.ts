import { describe, expect, it } from 'vitest';
import { anchorOf, boundsOf, largestPolygon, outerRings, type CountryShape } from './worldAtlas';

// A country of two islands: a big square (0..10) and a small one far away (50..51), as GeoJSON [longitude, latitude].
// Clockwise outer rings: d3 (and the Natural Earth atlas) measure spherical polygons that way.
const square = (x: number, y: number, s: number) => [[[x, y], [x, y + s], [x + s, y + s], [x + s, y], [x, y]]];
const islands: CountryShape = {
  type: 'Feature', properties: { name: 'Islandia' },
  geometry: { type: 'MultiPolygon', coordinates: [square(50, 50, 1), square(0, 0, 10)] }
};

describe('world atlas helpers (client map on the framework BaseMap)', () => {
  it('takes the largest polygon, so overseas parts never pull the marker into the sea', () => {
    expect(largestPolygon(islands)?.coordinates[0][2]).toEqual([10, 10]);
    const a = anchorOf(islands);
    expect(a.latitude).toBeCloseTo(5, 0);
    expect(a.longitude).toBeCloseTo(5, 0);
  });

  it('gives every outer ring as map points (latitude/longitude swapped from GeoJSON)', () => {
    const rings = outerRings(islands);
    expect(rings).toHaveLength(2);
    expect(rings[0][1]).toEqual({ latitude: 51, longitude: 50 });
  });

  it('fits a selected country to the box of its largest polygon', () => {
    expect(boundsOf(islands)).toEqual([{ latitude: 0, longitude: 0 }, { latitude: 10, longitude: 10 }]);
  });
});
