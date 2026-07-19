import { haversineKm, distanceKmFrom, Coordinates } from './haversine';

const BUDAPEST: Coordinates = { lat: 47.4979, lon: 19.0402 };
const VIENNA: Coordinates = { lat: 48.2082, lon: 16.3738 };

describe('haversineKm', () => {
  it('computes a known distance (Budapest-Vienna ~214km)', () => {
    const km = haversineKm(BUDAPEST, VIENNA);
    expect(km).toBeGreaterThan(210);
    expect(km).toBeLessThan(218);
  });

  it('returns 0 for identical coordinates', () => {
    expect(haversineKm(BUDAPEST, BUDAPEST)).toBe(0);
  });
});

describe('distanceKmFrom', () => {
  it('rounds distance to 1 decimal place', () => {
    const result = distanceKmFrom(BUDAPEST, VIENNA);
    expect(result).not.toBeNull();
    expect(Number.isInteger((result as number) * 10)).toBe(true);
  });

  it('returns null when lat is null', () => {
    expect(distanceKmFrom(BUDAPEST, { lat: null, lon: 19.04 })).toBeNull();
  });

  it('returns null when lon is null', () => {
    expect(distanceKmFrom(BUDAPEST, { lat: 47.5, lon: null })).toBeNull();
  });

  it('returns 0 for Budapest itself', () => {
    expect(distanceKmFrom(BUDAPEST, BUDAPEST)).toBe(0);
  });
});
