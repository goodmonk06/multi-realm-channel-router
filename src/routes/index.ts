import { FastifyInstance } from 'fastify';
import { routeRoutes } from './route';
import { channelRoutes } from './channels';
import { ruleRoutes } from './rules';
import { statsRoutes } from './stats';
import { templateRoutes } from './templates';
import { batchRoutes } from './batch';

export async function registerRoutes(server: FastifyInstance) {
  // Register all route modules
  await routeRoutes(server);
  await channelRoutes(server);
  await ruleRoutes(server);
  await statsRoutes(server);
  await templateRoutes(server);
  await batchRoutes(server);

  server.log.info('All routes registered successfully');
}
