import { describe, expect, it } from 'vitest';
import { lookupCityCoordinates } from './geocoding-reference.js';

describe('lookupCityCoordinates', () => {
  it('resolves a known city regardless of accent/case', () => {
    expect(lookupCityCoordinates('krakow')).toEqual(lookupCityCoordinates('Kraków'));
  });

  it('maps any "Budapest ..." variant (e.g. a district) to the capital coordinates', () => {
    const capital = lookupCityCoordinates('Budapest');
    expect(lookupCityCoordinates('Budapest XI. kerület')).toEqual(capital);
  });

  it('returns null for a city not in the reference', () => {
    expect(lookupCityCoordinates('Atlantis')).toBeNull();
  });
});
