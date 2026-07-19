import Fastify from 'fastify';
import { resolvePort } from './lib/resolve-port.js';
import { customerRoutes } from './routes/customers.js';

const app = Fastify({ logger: true });

await app.register(customerRoutes);

const port = resolvePort(process.env.PORT);

app
  .listen({ port, host: '0.0.0.0' })
  .catch((error) => {
    app.log.error(error);
    process.exit(1);
  });
