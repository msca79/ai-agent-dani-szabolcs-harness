import Fastify from 'fastify';
import { customerRoutes } from './routes/customers.js';

const app = Fastify({ logger: true });

await app.register(customerRoutes);

const port = Number(process.env.PORT ?? 3000);

app
  .listen({ port, host: '0.0.0.0' })
  .catch((error) => {
    app.log.error(error);
    process.exit(1);
  });
