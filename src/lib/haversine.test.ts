import { describe, expect, it } from 'vitest';
import { haversineKm } from './haversine.js';

const BUDAPEST = { lat: 47.4979, lon: 19.0402 };
const VIENNA = { lat: 48.2082, lon: 16.3738 };

describe('haversineKm', () => {
  it('returns ~214km between Budapest and Vienna', () => {
    const distance = haversineKm(BUDAPEST.lat, BUDAPEST.lon, VIENNA.lat, VIENNA.lon);
    expect(distance).not.toBeNull();
    expect(distance).toBeGreaterThan(210);
    expect(distance).toBeLessThan(220);
  });

  it('returns 0km for identical coordinates (Budapest to Budapest)', () => {
    const distance = haversineKm(BUDAPEST.lat, BUDAPEST.lon, BUDAPEST.lat, BUDAPEST.lon);
    expect(distance).toBe(0);
  });

  it('returns null when the target latitude is null', () => {
    expect(haversineKm(BUDAPEST.lat, BUDAPEST.lon, null, VIENNA.lon)).toBeNull();
  });

  it('returns null when the target longitude is null', () => {
    expect(haversineKm(BUDAPEST.lat, BUDAPEST.lon, VIENNA.lat, null)).toBeNull();
  });

  it('returns null when both target coordinates are null', () => {
    expect(haversineKm(BUDAPEST.lat, BUDAPEST.lon, null, null)).toBeNull();
  });

  it('does not throw for null coordinates', () => {
    expect(() => haversineKm(BUDAPEST.lat, BUDAPEST.lon, null, null)).not.toThrow();
  });

  it('returns a finite ~half-circumference distance for a near-antipodal point (no NaN from float drift)', () => {
    const antipodalLat = -BUDAPEST.lat;
    const antipodalLon = BUDAPEST.lon > 0 ? BUDAPEST.lon - 180 : BUDAPEST.lon + 180;
    const distance = haversineKm(BUDAPEST.lat, BUDAPEST.lon, antipodalLat, antipodalLon);
    expect(distance).not.toBeNull();
    expect(Number.isNaN(distance)).toBe(false);
    expect(distance).toBeGreaterThan(19900);
    expect(distance).toBeLessThan(20100);
  });
});
