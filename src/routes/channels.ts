import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../config/database';
import { RealmType } from '../types';

const createChannelSchema = z.object({
  communityId: z.string().min(1),
  realmType: z.enum(['line', 'discord', 'slack', 'instagram', 'other']),
  externalChannelId: z.string().min(1),
  label: z.string().optional(),
  metaJson: z.record(z.unknown()).optional(),
});

const updateChannelSchema = z.object({
  label: z.string().optional(),
  metaJson: z.record(z.unknown()).optional(),
});

export async function channelRoutes(server: FastifyInstance) {
  /**
   * GET /api/channels
   * List all realm channels for a community
   */
  server.get('/api/channels', async (request, reply) => {
    const { communityId } = request.query as { communityId?: string };

    if (!communityId) {
      return reply.code(400).send({ error: 'communityId query parameter is required' });
    }

    const channels = await prisma.realmChannel.findMany({
      where: { communityId },
      orderBy: { createdAt: 'desc' },
    });

    return reply.send({ channels });
  });

  /**
   * POST /api/channels
   * Create a new realm channel
   */
  server.post('/api/channels', async (request, reply) => {
    try {
      const body = createChannelSchema.parse(request.body);

      const channel = await prisma.realmChannel.create({
        data: {
          communityId: body.communityId,
          realmType: body.realmType as RealmType,
          externalChannelId: body.externalChannelId,
          label: body.label,
          metaJson: body.metaJson,
        },
      });

      return reply.code(201).send({ channel });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation failed', details: error.errors });
      }

      server.log.error('Channel creation error:', error);
      return reply.code(500).send({
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  });

  /**
   * GET /api/channels/:id
   * Get a specific realm channel
   */
  server.get('/api/channels/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const channel = await prisma.realmChannel.findUnique({
      where: { id },
    });

    if (!channel) {
      return reply.code(404).send({ error: 'Channel not found' });
    }

    return reply.send({ channel });
  });

  /**
   * PATCH /api/channels/:id
   * Update a realm channel
   */
  server.patch('/api/channels/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const body = updateChannelSchema.parse(request.body);

      const channel = await prisma.realmChannel.update({
        where: { id },
        data: {
          label: body.label,
          metaJson: body.metaJson,
        },
      });

      return reply.send({ channel });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation failed', details: error.errors });
      }

      server.log.error('Channel update error:', error);
      return reply.code(500).send({
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  });

  /**
   * DELETE /api/channels/:id
   * Delete a realm channel
   */
  server.delete('/api/channels/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      await prisma.realmChannel.delete({
        where: { id },
      });

      return reply.code(204).send();
    } catch (error) {
      server.log.error('Channel deletion error:', error);
      return reply.code(500).send({
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  });
}
