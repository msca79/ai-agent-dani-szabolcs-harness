import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';
import { distanceKmFrom } from '../lib/haversine';
import { BUDAPEST_COORDINATES } from '../lib/geo-reference';

export async function customerRoutes(app: FastifyInstance) {
  app.get('/customers/count', async () => {
    const count = await prisma.customer.count();
    return { count };
  });

  app.get('/customers/by-distance', async () => {
    const customers = await prisma.customer.findMany();

    const withDistance = customers.map((customer) => ({
      ...customer,
      distanceKm: distanceKmFrom(BUDAPEST_COORDINATES, {
        lat: customer.lat,
        lon: customer.lon,
      }),
    }));

    withDistance.sort((a, b) => {
      if (a.distanceKm === null && b.distanceKm === null) {
        return a.name.localeCompare(b.name, 'hu');
      }
      if (a.distanceKm === null) return 1;
      if (b.distanceKm === null) return -1;
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      return a.name.localeCompare(b.name, 'hu');
    });

    return withDistance;
  });
}
