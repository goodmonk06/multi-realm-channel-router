import { FastifyInstance } from 'fastify';
import { routeRoutes } from './route';
import { channelRoutes } from './channels';
import { ruleRoutes } from './rules';
import { statsRoutes } from './stats';

export async function registerRoutes(server: FastifyInstance) {
  // Register all route modules
  await routeRoutes(server);
  await channelRoutes(server);
  await ruleRoutes(server);
  await statsRoutes(server);

  server.log.info('All routes registered successfully');
}
