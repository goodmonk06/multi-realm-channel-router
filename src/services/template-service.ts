import { prisma } from '../config/database';
import { NotFoundError, ValidationError } from '../lib/errors';
import { logger } from '../lib/logger';
import { metrics, METRICS } from '../lib/metrics';
import { eventBus, createEvent, TemplateUsedEvent } from '../lib/events';

export interface CreateTemplateInput {
  communityId: string;
  name: string;
  description?: string;
  content: string;
  variables: string[];
  tags?: string[];
}

export interface UpdateTemplateInput {
  name?: string;
  description?: string;
  content?: string;
  variables?: string[];
  tags?: string[];
  isActive?: boolean;
}

export interface InterpolateVariables {
  [key: string]: string | number | boolean;
}

/**
 * Service for managing message templates
 */
export class TemplateService {
  /**
   * Create a new message template
   */
  async createTemplate(input: CreateTemplateInput) {
    logger.info('Creating message template', { communityId: input.communityId, name: input.name });

    // Validate that variables in content match declared variables
    const contentVars = this.extractVariablesFromContent(input.content);
    const declaredVars = new Set(input.variables);

    const undeclaredVars = contentVars.filter((v) => !declaredVars.has(v));
    if (undeclaredVars.length > 0) {
      throw new ValidationError(
        'Template contains undeclared variables',
        { undeclaredVariables: undeclaredVars }
      );
    }

    const template = await prisma.messageTemplate.create({
      data: {
        communityId: input.communityId,
        name: input.name,
        description: input.description,
        content: input.content,
        variables: input.variables,
        tags: input.tags || [],
      },
    });

    metrics.incrementCounter('templates_created_total', { communityId: input.communityId });
    logger.info('Template created successfully', { templateId: template.id });

    return template;
  }

  /**
   * Get template by ID
   */
  async getTemplate(id: string) {
    const template = await prisma.messageTemplate.findUnique({
      where: { id },
    });

    if (!template) {
      throw new NotFoundError('MessageTemplate', id);
    }

    return template;
  }

  /**
   * List templates for a community
   */
  async listTemplates(communityId: string, options?: { tags?: string[]; isActive?: boolean }) {
    const where: any = { communityId };

    if (options?.tags && options.tags.length > 0) {
      where.tags = { hasSome: options.tags };
    }

    if (options?.isActive !== undefined) {
      where.isActive = options.isActive;
    }

    const templates = await prisma.messageTemplate.findMany({
      where,
      orderBy: [{ usageCount: 'desc' }, { createdAt: 'desc' }],
    });

    return templates;
  }

  /**
   * Update a template
   */
  async updateTemplate(id: string, input: UpdateTemplateInput) {
    logger.info('Updating template', { templateId: id });

    // If content or variables are being updated, validate them
    if (input.content || input.variables) {
      const current = await this.getTemplate(id);
      const newContent = input.content || current.content;
      const newVariables = input.variables || current.variables;

      const contentVars = this.extractVariablesFromContent(newContent);
      const declaredVars = new Set(newVariables);

      const undeclaredVars = contentVars.filter((v) => !declaredVars.has(v));
      if (undeclaredVars.length > 0) {
        throw new ValidationError(
          'Template contains undeclared variables',
          { undeclaredVariables: undeclaredVars }
        );
      }
    }

    const template = await prisma.messageTemplate.update({
      where: { id },
      data: input,
    });

    logger.info('Template updated successfully', { templateId: id });
    return template;
  }

  /**
   * Delete a template
   */
  async deleteTemplate(id: string) {
    logger.info('Deleting template', { templateId: id });

    await prisma.messageTemplate.delete({
      where: { id },
    });

    metrics.incrementCounter('templates_deleted_total');
    logger.info('Template deleted successfully', { templateId: id });
  }

  /**
   * Interpolate template with variables
   */
  async interpolateTemplate(templateId: string, variables: InterpolateVariables): Promise<string> {
    const template = await this.getTemplate(templateId);

    if (!template.isActive) {
      throw new ValidationError('Template is not active');
    }

    // Check all required variables are provided
    const missingVars = template.variables.filter((v) => !(v in variables));
    if (missingVars.length > 0) {
      throw new ValidationError(
        'Missing required variables',
        { missingVariables: missingVars }
      );
    }

    // Interpolate variables in content
    let content = template.content;
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      content = content.replace(regex, String(value));
    }

    // Increment usage count
    await prisma.messageTemplate.update({
      where: { id: templateId },
      data: { usageCount: { increment: 1 } },
    });

    // Emit event
    await eventBus.emit(
      createEvent<TemplateUsedEvent>('template.used', {
        templateId: template.id,
        templateName: template.name,
        communityId: template.communityId,
        variables,
      })
    );

    metrics.incrementCounter('template_usage_total', {
      templateId: template.id,
      communityId: template.communityId,
    });

    return content;
  }

  /**
   * Get template analytics
   */
  async getTemplateAnalytics(communityId: string) {
    const templates = await prisma.messageTemplate.findMany({
      where: { communityId },
      select: {
        id: true,
        name: true,
        usageCount: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: {
            routedMessages: true,
          },
        },
      },
      orderBy: { usageCount: 'desc' },
    });

    const totalTemplates = templates.length;
    const activeTemplates = templates.filter((t) => t.isActive).length;
    const totalUsage = templates.reduce((sum, t) => sum + t.usageCount, 0);

    return {
      totalTemplates,
      activeTemplates,
      totalUsage,
      templates: templates.map((t) => ({
        id: t.id,
        name: t.name,
        usageCount: t.usageCount,
        messagesSent: t._count.routedMessages,
        isActive: t.isActive,
        createdAt: t.createdAt,
      })),
    };
  }

  /**
   * Extract variable names from template content
   */
  private extractVariablesFromContent(content: string): string[] {
    const regex = /{{\\s*([a-zA-Z0-9_]+)\\s*}}/g;
    const variables: string[] = [];
    let match;

    while ((match = regex.exec(content)) !== null) {
      if (!variables.includes(match[1])) {
        variables.push(match[1]);
      }
    }

    return variables;
  }
}

export const templateService = new TemplateService();
