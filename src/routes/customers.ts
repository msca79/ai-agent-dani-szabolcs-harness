import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';

export async function customerRoutes(app: FastifyInstance) {
  app.get('/customers/count', async () => {
    const count = await prisma.customer.count();
    return { count };
  });
}
