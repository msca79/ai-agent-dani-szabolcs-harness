import type { FastifyInstance } from 'fastify';
import { prisma } from '../db/client.js';
import { listCustomersByDistance } from '../services/customer-distance.js';

export async function customerRoutes(app: FastifyInstance): Promise<void> {
  app.get('/customers/count', async () => {
    const count = await prisma.customer.count();
    return { count };
  });

  app.get('/customers/by-distance', async () => {
    return listCustomersByDistance();
  });
}
