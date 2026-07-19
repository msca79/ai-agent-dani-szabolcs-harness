import { describe, expect, it } from 'vitest';
import { buildDistanceSortedDtos, type CustomerLike } from './customer-distance.js';

const BUDAPEST = { lat: 47.4979, lon: 19.0402 };
const VIENNA = { lat: 48.2082, lon: 16.3738 };

function customer(overrides: Partial<CustomerLike> & { id: number; name: string }): CustomerLike {
  return {
    telepules: 'Unknown',
    lat: null,
    lon: null,
    ...overrides,
  };
}

describe('buildDistanceSortedDtos', () => {
  it('sorts ascending by distance, Budapest first at 0km', () => {
    const result = buildDistanceSortedDtos([
      customer({ id: 1, name: 'Far', telepules: 'Vienna', ...VIENNA }),
      customer({ id: 2, name: 'Near', telepules: 'Budapest', ...BUDAPEST }),
    ]);

    expect(result.map((c) => c.name)).toEqual(['Near', 'Far']);
    expect(result[0].distanceKm).toBe(0);
    expect(result[1].distanceKm).toBeGreaterThan(200);
  });

  it('breaks exact raw-distance ties by name, ascending', () => {
    const result = buildDistanceSortedDtos([
      customer({ id: 1, name: 'Zeta', telepules: 'Budapest', ...BUDAPEST }),
      customer({ id: 2, name: 'Alpha', telepules: 'Budapest', ...BUDAPEST }),
    ]);

    expect(result.map((c) => c.name)).toEqual(['Alpha', 'Zeta']);
  });

  it('places null-coordinate customers after all resolved ones', () => {
    const result = buildDistanceSortedDtos([
      customer({ id: 1, name: 'Unknown City', telepules: 'Atlantis' }),
      customer({ id: 2, name: 'Known', telepules: 'Vienna', ...VIENNA }),
    ]);

    expect(result.map((c) => c.name)).toEqual(['Known', 'Unknown City']);
    expect(result[1].distanceKm).toBeNull();
  });

  it('breaks ties within the null-distance group by name, ascending', () => {
    const result = buildDistanceSortedDtos([
      customer({ id: 1, name: 'Zeta', telepules: 'Atlantis' }),
      customer({ id: 2, name: 'Alpha', telepules: 'Narnia' }),
    ]);

    expect(result.map((c) => c.name)).toEqual(['Alpha', 'Zeta']);
    expect(result.every((c) => c.distanceKm === null)).toBe(true);
  });

  it('rounds distanceKm to 1 decimal without affecting sort order (raw-value ordering preserved)', () => {
    // Two points whose raw distances differ but round to the same display value.
    const result = buildDistanceSortedDtos([
      customer({ id: 1, name: 'B', telepules: 'X', lat: BUDAPEST.lat + 0.0005, lon: BUDAPEST.lon }),
      customer({ id: 2, name: 'A', telepules: 'Y', lat: BUDAPEST.lat + 0.0009, lon: BUDAPEST.lon }),
    ]);

    // Both round to the same displayed distanceKm, but the raw-closer one (id 1) sorts first
    // regardless of its name losing alphabetically to 'A' -- proves sort uses the raw value.
    expect(result.map((c) => c.id)).toEqual([1, 2]);
  });

  it('DTO carries only the AD-9 field allowlist -- no extra fields leak through', () => {
    const [dto] = buildDistanceSortedDtos([
      customer({ id: 1, name: 'Only', telepules: 'Budapest', ...BUDAPEST }),
    ]);

    expect(Object.keys(dto).sort()).toEqual(
      ['distanceKm', 'id', 'lat', 'lon', 'name', 'telepules'].sort(),
    );
  });
});
