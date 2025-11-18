import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { batchService } from '../services/batch-service';

const routeContextSchema = z.object({
  communityId: z.string().min(1),
  purpose: z.string().optional(),
  content: z.string().min(1),
  audienceHints: z.record(z.unknown()).optional(),
  metadata: z.record(z.unknown()).optional(),
});

const batchRouteSchema = z.object({
  communityId: z.string().min(1),
  name: z.string().optional(),
  messages: z.array(routeContextSchema).min(1),
});

export async function batchRoutes(server: FastifyInstance) {
  /**
   * POST /api/batch - Create batch routing job
   */
  server.post('/api/batch', async (request, reply) => {
    try {
      const body = batchRouteSchema.parse(request.body);
      const jobId = await batchService.createBatchJob(body);

      return reply.code(202).send({
        jobId,
        message: 'Batch job created and processing',
      });
    } catch (error) {
      server.log.error('Batch creation error:', error);
      throw error;
    }
  });

  /**
   * GET /api/batch/:jobId - Get batch job status
   */
  server.get('/api/batch/:jobId', async (request, reply) => {
    const { jobId } = request.params as { jobId: string };
    const status = await batchService.getBatchJobStatus(jobId);
    return reply.send(status);
  });

  /**
   * GET /api/batch - List batch jobs
   */
  server.get('/api/batch', async (request, reply) => {
    const { communityId, status, limit } = request.query as {
      communityId?: string;
      status?: string;
      limit?: string;
    };

    if (!communityId) {
      return reply.code(400).send({ error: 'communityId query parameter is required' });
    }

    const jobs = await batchService.listBatchJobs(communityId, {
      status: status as any,
      limit: limit ? parseInt(limit, 10) : undefined,
    });

    return reply.send({ jobs });
  });

  /**
   * POST /api/batch/:jobId/cancel - Cancel batch job
   */
  server.post('/api/batch/:jobId/cancel', async (request, reply) => {
    const { jobId } = request.params as { jobId: string };
    await batchService.cancelBatchJob(jobId);
    return reply.send({ message: 'Batch job cancelled' });
  });

  /**
   * GET /api/batch/:jobId/messages - Get batch job messages
   */
  server.get('/api/batch/:jobId/messages', async (request, reply) => {
    const { jobId } = request.params as { jobId: string };
    const { status, limit } = request.query as { status?: string; limit?: string };

    const messages = await batchService.getBatchJobMessages(jobId, {
      status,
      limit: limit ? parseInt(limit, 10) : undefined,
    });

    return reply.send({ messages });
  });
}
