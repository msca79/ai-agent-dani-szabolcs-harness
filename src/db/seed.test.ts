import { describe, expect, it } from 'vitest';
import { findDuplicateNames, isValidSeedCustomer } from './seed.js';

describe('isValidSeedCustomer', () => {
  it('accepts a well-formed seed entry', () => {
    expect(
      isValidSeedCustomer({
        name: 'Anna Kovács',
        budget: 850,
        location: { city: 'Budapest', countryCode: 'HU' },
        note: 'note',
      }),
    ).toBe(true);
  });

  it('rejects an entry missing location', () => {
    expect(isValidSeedCustomer({ name: 'No City' })).toBe(false);
  });

  it('rejects an entry missing location.city', () => {
    expect(isValidSeedCustomer({ name: 'No City', location: { countryCode: 'HU' } })).toBe(false);
  });

  it('rejects an entry missing name', () => {
    expect(isValidSeedCustomer({ location: { city: 'Budapest' } })).toBe(false);
  });

  it('rejects non-object entries', () => {
    expect(isValidSeedCustomer('not an object')).toBe(false);
    expect(isValidSeedCustomer(null)).toBe(false);
  });
});

describe('findDuplicateNames', () => {
  it('returns an empty array when all names are unique', () => {
    expect(findDuplicateNames([{ name: 'A' }, { name: 'B' }])).toEqual([]);
  });

  it('reports a name that appears more than once', () => {
    expect(findDuplicateNames([{ name: 'A' }, { name: 'B' }, { name: 'A' }])).toEqual(['A']);
  });
});
