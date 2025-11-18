import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { templateService } from '../services/template-service';

const createTemplateSchema = z.object({
  communityId: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  content: z.string().min(1),
  variables: z.array(z.string()),
  tags: z.array(z.string()).optional(),
});

const updateTemplateSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  content: z.string().optional(),
  variables: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

const interpolateSchema = z.object({
  variables: z.record(z.union([z.string(), z.number(), z.boolean()])),
});

export async function templateRoutes(server: FastifyInstance) {
  /**
   * GET /api/templates - List templates
   */
  server.get('/api/templates', async (request, reply) => {
    const { communityId, tags, isActive } = request.query as {
      communityId?: string;
      tags?: string;
      isActive?: string;
    };

    if (!communityId) {
      return reply.code(400).send({ error: 'communityId query parameter is required' });
    }

    const parsedTags = tags ? tags.split(',') : undefined;
    const parsedIsActive = isActive === 'true' ? true : isActive === 'false' ? false : undefined;

    const templates = await templateService.listTemplates(communityId, {
      tags: parsedTags,
      isActive: parsedIsActive,
    });

    return reply.send({ templates });
  });

  /**
   * POST /api/templates - Create template
   */
  server.post('/api/templates', async (request, reply) => {
    try {
      const body = createTemplateSchema.parse(request.body);
      const template = await templateService.createTemplate(body);
      return reply.code(201).send({ template });
    } catch (error) {
      server.log.error('Template creation error:', error);
      throw error;
    }
  });

  /**
   * GET /api/templates/:id - Get template
   */
  server.get('/api/templates/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const template = await templateService.getTemplate(id);
    return reply.send({ template });
  });

  /**
   * PATCH /api/templates/:id - Update template
   */
  server.patch('/api/templates/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const body = updateTemplateSchema.parse(request.body);
      const template = await templateService.updateTemplate(id, body);
      return reply.send({ template });
    } catch (error) {
      server.log.error('Template update error:', error);
      throw error;
    }
  });

  /**
   * DELETE /api/templates/:id - Delete template
   */
  server.delete('/api/templates/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await templateService.deleteTemplate(id);
    return reply.code(204).send();
  });

  /**
   * POST /api/templates/:id/interpolate - Interpolate template
   */
  server.post('/api/templates/:id/interpolate', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const body = interpolateSchema.parse(request.body);
      const content = await templateService.interpolateTemplate(id, body.variables);
      return reply.send({ content });
    } catch (error) {
      server.log.error('Template interpolation error:', error);
      throw error;
    }
  });

  /**
   * GET /api/templates/analytics/:communityId - Get template analytics
   */
  server.get('/api/templates/analytics/:communityId', async (request, reply) => {
    const { communityId } = request.params as { communityId: string };
    const analytics = await templateService.getTemplateAnalytics(communityId);
    return reply.send(analytics);
  });
}
