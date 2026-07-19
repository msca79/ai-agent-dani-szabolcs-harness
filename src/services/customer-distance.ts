import { BUDAPEST_COORDINATES } from '../lib/geocoding-reference.js';
import { haversineKm } from '../lib/haversine.js';
import { prisma } from '../db/client.js';

export interface CustomerDistanceDTO {
  id: number;
  name: string;
  telepules: string;
  lat: number | null;
  lon: number | null;
  distanceKm: number | null;
}

export interface CustomerLike {
  id: number;
  name: string;
  telepules: string;
  lat: number | null;
  lon: number | null;
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * AD-4: sorts by the raw (unrounded) distance to Budapest; rounding happens
 * only at DTO-mapping time and never influences ordering. `name` is the
 * tiebreak both for exact raw-distance ties and within the null group.
 * AD-9: the returned DTO carries only { id, name, telepules, lat, lon,
 * distanceKm } -- budget/note are never forwarded.
 */
export function buildDistanceSortedDtos(customers: CustomerLike[]): CustomerDistanceDTO[] {
  const withRawDistance = customers.map((customer) => ({
    customer,
    rawDistanceKm: haversineKm(
      BUDAPEST_COORDINATES.lat,
      BUDAPEST_COORDINATES.lon,
      customer.lat,
      customer.lon,
    ),
  }));

  withRawDistance.sort((a, b) => {
    if (a.rawDistanceKm === null && b.rawDistanceKm === null) {
      return a.customer.name.localeCompare(b.customer.name);
    }
    if (a.rawDistanceKm === null) return 1;
    if (b.rawDistanceKm === null) return -1;
    if (a.rawDistanceKm !== b.rawDistanceKm) return a.rawDistanceKm - b.rawDistanceKm;
    return a.customer.name.localeCompare(b.customer.name);
  });

  return withRawDistance.map(({ customer, rawDistanceKm }) => ({
    id: customer.id,
    name: customer.name,
    telepules: customer.telepules,
    lat: customer.lat,
    lon: customer.lon,
    distanceKm: rawDistanceKm === null ? null : roundToOneDecimal(rawDistanceKm),
  }));
}

export async function listCustomersByDistance(): Promise<CustomerDistanceDTO[]> {
  const customers = await prisma.customer.findMany();
  return buildDistanceSortedDtos(customers);
}
