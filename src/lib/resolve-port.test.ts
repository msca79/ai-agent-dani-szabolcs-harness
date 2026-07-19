import { describe, expect, it } from 'vitest';
import { resolvePort } from './resolve-port.js';

describe('resolvePort', () => {
  it('defaults to 3000 when PORT is unset', () => {
    expect(resolvePort(undefined)).toBe(3000);
  });

  it('parses a valid numeric PORT', () => {
    expect(resolvePort('8080')).toBe(8080);
  });

  it('throws for a non-numeric PORT', () => {
    expect(() => resolvePort('abc')).toThrow(/Invalid PORT/);
  });

  it('throws for a zero or negative PORT', () => {
    expect(() => resolvePort('0')).toThrow(/Invalid PORT/);
    expect(() => resolvePort('-5')).toThrow(/Invalid PORT/);
  });

  it('throws for a non-integer PORT', () => {
    expect(() => resolvePort('3000.5')).toThrow(/Invalid PORT/);
  });
});
