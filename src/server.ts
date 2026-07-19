import Fastify from 'fastify';
import { customerRoutes } from './routes/customers';

export function buildServer() {
  const app = Fastify({ logger: true });
  app.register(customerRoutes);
  return app;
}

if (require.main === module) {
  const app = buildServer();
  const port = Number(process.env.PORT ?? 3000);
  app.listen({ port, host: '0.0.0.0' }).catch((error) => {
    app.log.error(error);
    process.exit(1);
  });
}
