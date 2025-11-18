import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../config/database';

const createRuleSchema = z.object({
  communityId: z.string().min(1),
  key: z.string().min(1),
  description: z.string().optional(),
  criteriaJson: z.record(z.unknown()),
  targetRealmChannelId: z.string().min(1),
  priority: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

const updateRuleSchema = z.object({
  description: z.string().optional(),
  criteriaJson: z.record(z.unknown()).optional(),
  targetRealmChannelId: z.string().optional(),
  priority: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

export async function ruleRoutes(server: FastifyInstance) {
  /**
   * GET /api/rules
   * List all routing rules for a community
   */
  server.get('/api/rules', async (request, reply) => {
    const { communityId } = request.query as { communityId?: string };

    if (!communityId) {
      return reply.code(400).send({ error: 'communityId query parameter is required' });
    }

    const rules = await prisma.routingRule.findMany({
      where: { communityId },
      include: {
        targetRealmChannel: true,
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });

    return reply.send({ rules });
  });

  /**
   * POST /api/rules
   * Create a new routing rule
   */
  server.post('/api/rules', async (request, reply) => {
    try {
      const body = createRuleSchema.parse(request.body);

      const rule = await prisma.routingRule.create({
        data: {
          communityId: body.communityId,
          key: body.key,
          description: body.description,
          criteriaJson: body.criteriaJson,
          targetRealmChannelId: body.targetRealmChannelId,
          priority: body.priority,
          isActive: body.isActive,
        },
        include: {
          targetRealmChannel: true,
        },
      });

      return reply.code(201).send({ rule });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation failed', details: error.errors });
      }

      server.log.error('Rule creation error:', error);
      return reply.code(500).send({
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  });

  /**
   * GET /api/rules/:id
   * Get a specific routing rule
   */
  server.get('/api/rules/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const rule = await prisma.routingRule.findUnique({
      where: { id },
      include: {
        targetRealmChannel: true,
      },
    });

    if (!rule) {
      return reply.code(404).send({ error: 'Rule not found' });
    }

    return reply.send({ rule });
  });

  /**
   * PATCH /api/rules/:id
   * Update a routing rule
   */
  server.patch('/api/rules/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const body = updateRuleSchema.parse(request.body);

      const rule = await prisma.routingRule.update({
        where: { id },
        data: {
          description: body.description,
          criteriaJson: body.criteriaJson,
          targetRealmChannelId: body.targetRealmChannelId,
          priority: body.priority,
          isActive: body.isActive,
        },
        include: {
          targetRealmChannel: true,
        },
      });

      return reply.send({ rule });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation failed', details: error.errors });
      }

      server.log.error('Rule update error:', error);
      return reply.code(500).send({
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  });

  /**
   * DELETE /api/rules/:id
   * Delete a routing rule
   */
  server.delete('/api/rules/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      await prisma.routingRule.delete({
        where: { id },
      });

      return reply.code(204).send();
    } catch (error) {
      server.log.error('Rule deletion error:', error);
      return reply.code(500).send({
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  });
}
