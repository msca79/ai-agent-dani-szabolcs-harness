import { normalizeCity } from './normalize-city.js';

export interface Coordinates {
  lat: number;
  lon: number;
}

const CITY_COORDINATES: Record<string, Coordinates> = {
  amsterdam: { lat: 52.3676, lon: 4.9041 },
  barcelona: { lat: 41.3851, lon: 2.1734 },
  bucharest: { lat: 44.4268, lon: 26.1025 },
  budapest: { lat: 47.4979, lon: 19.0402 },
  copenhagen: { lat: 55.6761, lon: 12.5683 },
  dublin: { lat: 53.3498, lon: -6.2603 },
  krakow: { lat: 50.0647, lon: 19.945 },
  lisbon: { lat: 38.7223, lon: -9.1393 },
  ljubljana: { lat: 46.0569, lon: 14.5058 },
  lyon: { lat: 45.764, lon: 4.8357 },
  milan: { lat: 45.4642, lon: 9.19 },
  munich: { lat: 48.1351, lon: 11.582 },
  prague: { lat: 50.0755, lon: 14.4378 },
  stockholm: { lat: 59.3293, lon: 18.0686 },
  vienna: { lat: 48.2082, lon: 16.3738 },
};

export const BUDAPEST_COORDINATES: Coordinates = CITY_COORDINATES.budapest;

export function lookupCityCoordinates(city: string): Coordinates | null {
  const normalized = normalizeCity(city);

  if (normalized.startsWith('budapest')) {
    return BUDAPEST_COORDINATES;
  }

  return CITY_COORDINATES[normalized] ?? null;
}
