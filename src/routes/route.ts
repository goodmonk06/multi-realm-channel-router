import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { routingEngine } from '../services/routing-engine';
import { prisma } from '../config/database';

const routeMessageSchema = z.object({
  communityId: z.string().min(1, 'Community ID is required'),
  purpose: z.string().optional(),
  content: z.string().min(1, 'Content is required'),
  audienceHints: z.record(z.unknown()).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export async function routeRoutes(server: FastifyInstance) {
  /**
   * POST /api/route
   * Route a message based on rules
   */
  server.post('/api/route', async (request, reply) => {
    try {
      const body = routeMessageSchema.parse(request.body);

      const result = await routingEngine.routeMessage({
        communityId: body.communityId,
        purpose: body.purpose,
        content: body.content,
        audienceHints: body.audienceHints,
        metadata: body.metadata,
      });

      if (!result.success) {
        return reply.code(500).send({
          success: false,
          messageId: result.logId,
          error: result.error || 'Failed to route message',
        });
      }

      // Fetch channel info for response
      const log = await prisma.routedMessageLog.findUnique({
        where: { id: result.logId },
        include: {
          realmChannel: true,
          rule: true,
        },
      });

      return reply.code(200).send({
        success: true,
        messageId: result.logId,
        ruleMatched: result.matchedRule
          ? {
              key: result.matchedRule.key,
              description: result.matchedRule.description,
            }
          : undefined,
        channelInfo: log?.realmChannel
          ? {
              realmType: log.realmChannel.realmType,
              label: log.realmChannel.label ?? undefined,
            }
          : undefined,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({
          success: false,
          error: 'Validation failed',
          details: error.errors,
        });
      }

      server.log.error('Route error:', error);
      return reply.code(500).send({
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  });
}
