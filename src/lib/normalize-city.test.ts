import { describe, expect, it } from 'vitest';
import { normalizeCity } from './normalize-city.js';

describe('normalizeCity', () => {
  it('lowercases', () => {
    expect(normalizeCity('Budapest')).toBe('budapest');
  });

  it('strips accents', () => {
    expect(normalizeCity('Kraków')).toBe('krakow');
  });

  it('trims surrounding whitespace', () => {
    expect(normalizeCity('  Vienna  ')).toBe('vienna');
  });

  it('is case- and accent-independent for the same city', () => {
    expect(normalizeCity('KRAKÓW')).toBe(normalizeCity('krakow'));
  });
});
