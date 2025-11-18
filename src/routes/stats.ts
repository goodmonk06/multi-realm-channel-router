import { FastifyInstance } from 'fastify';
import { routingEngine } from '../services/routing-engine';
import { prisma } from '../config/database';

export async function statsRoutes(server: FastifyInstance) {
  /**
   * GET /api/stats/:communityId
   * Get routing statistics for a community
   */
  server.get('/api/stats/:communityId', async (request, reply) => {
    const { communityId } = request.params as { communityId: string };

    const stats = await routingEngine.getRoutingStats(communityId);

    return reply.send({ stats });
  });

  /**
   * GET /api/logs
   * Get message logs with optional filtering
   */
  server.get('/api/logs', async (request, reply) => {
    const { communityId, status, limit = '50', offset = '0' } = request.query as {
      communityId?: string;
      status?: string;
      limit?: string;
      offset?: string;
    };

    if (!communityId) {
      return reply.code(400).send({ error: 'communityId query parameter is required' });
    }

    const logs = await prisma.routedMessageLog.findMany({
      where: {
        realmChannel: { communityId },
        ...(status && { status: status as 'success' | 'failed' }),
      },
      include: {
        rule: {
          select: {
            key: true,
            description: true,
          },
        },
        realmChannel: {
          select: {
            realmType: true,
            label: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit, 10),
      skip: parseInt(offset, 10),
    });

    const total = await prisma.routedMessageLog.count({
      where: {
        realmChannel: { communityId },
        ...(status && { status: status as 'success' | 'failed' }),
      },
    });

    return reply.send({
      logs,
      pagination: {
        total,
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
      },
    });
  });
}
