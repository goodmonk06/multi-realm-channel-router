import { prisma } from '../config/database';
import { adapterRegistry } from '../adapters';
import { RouteContext, MatchedRule, RoutingCriteria } from '../types';
import { MessageStatus } from '@prisma/client';

/**
 * Core routing engine
 * Evaluates rules and routes messages to appropriate channels
 */
export class RoutingEngine {
  /**
   * Evaluate criteria against incoming context
   * Returns true if the rule matches the context
   */
  private evaluateCriteria(criteria: RoutingCriteria, context: RouteContext): boolean {
    // Check purpose match
    if (criteria.purpose && criteria.purpose !== context.purpose) {
      return false;
    }

    // Check audience type if provided
    if (criteria.audienceType && context.audienceHints?.audienceType !== criteria.audienceType) {
      return false;
    }

    // Check tags if provided
    if (criteria.tags && Array.isArray(criteria.tags)) {
      const contextTags = context.audienceHints?.tags as string[] | undefined;
      if (!contextTags || !criteria.tags.some((tag) => contextTags.includes(tag))) {
        return false;
      }
    }

    // Check custom fields
    if (criteria.customFields) {
      for (const [key, value] of Object.entries(criteria.customFields)) {
        if (context.metadata?.[key] !== value) {
          return false;
        }
      }
    }

    return true;
  }

  /**
   * Find the best matching rule for the given context
   * Rules are sorted by priority (higher priority first)
   */
  async findMatchingRule(context: RouteContext): Promise<MatchedRule | null> {
    const rules = await prisma.routingRule.findMany({
      where: {
        communityId: context.communityId,
        isActive: true,
      },
      orderBy: {
        priority: 'desc', // Higher priority first
      },
    });

    for (const rule of rules) {
      const criteria = rule.criteriaJson as RoutingCriteria;

      if (this.evaluateCriteria(criteria, context)) {
        return {
          id: rule.id,
          key: rule.key,
          description: rule.description ?? undefined,
          targetRealmChannelId: rule.targetRealmChannelId,
          priority: rule.priority,
        };
      }
    }

    return null;
  }

  /**
   * Route a message based on the context
   * Returns the log ID of the routed message
   */
  async routeMessage(context: RouteContext): Promise<{
    success: boolean;
    logId: string;
    matchedRule?: MatchedRule;
    error?: string;
  }> {
    try {
      // Find matching rule
      const matchedRule = await this.findMatchingRule(context);

      if (!matchedRule) {
        throw new Error('No matching routing rule found');
      }

      // Get the target realm channel
      const realmChannel = await prisma.realmChannel.findUnique({
        where: { id: matchedRule.targetRealmChannelId },
      });

      if (!realmChannel) {
        throw new Error('Target realm channel not found');
      }

      // Get the appropriate adapter
      const adapter = adapterRegistry.getAdapter(realmChannel.realmType);

      // Send the message
      const result = await adapter.sendMessage({
        channelId: realmChannel.externalChannelId,
        content: context.content,
        metadata: context.metadata,
      });

      // Log the result
      const log = await prisma.routedMessageLog.create({
        data: {
          ruleId: matchedRule.id,
          realmChannelId: realmChannel.id,
          payloadJson: {
            context,
            result: {
              externalMessageId: result.externalMessageId,
            },
          },
          status: result.success ? MessageStatus.success : MessageStatus.failed,
          errorMessage: result.error,
        },
      });

      if (!result.success) {
        return {
          success: false,
          logId: log.id,
          matchedRule,
          error: result.error,
        };
      }

      return {
        success: true,
        logId: log.id,
        matchedRule,
      };
    } catch (error) {
      // Log the error
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      // Try to create an error log even if matching failed
      const log = await prisma.routedMessageLog.create({
        data: {
          ruleId: null,
          realmChannelId: context.metadata?.fallbackChannelId as string | undefined || '',
          payloadJson: { context },
          status: MessageStatus.failed,
          errorMessage,
        },
      }).catch(() => null);

      return {
        success: false,
        logId: log?.id || 'error',
        error: errorMessage,
      };
    }
  }

  /**
   * Get routing statistics for a community
   */
  async getRoutingStats(communityId: string) {
    const [totalMessages, successCount, failedCount, ruleUsage] = await Promise.all([
      prisma.routedMessageLog.count({
        where: {
          realmChannel: { communityId },
        },
      }),
      prisma.routedMessageLog.count({
        where: {
          realmChannel: { communityId },
          status: MessageStatus.success,
        },
      }),
      prisma.routedMessageLog.count({
        where: {
          realmChannel: { communityId },
          status: MessageStatus.failed,
        },
      }),
      prisma.routedMessageLog.groupBy({
        by: ['ruleId'],
        where: {
          realmChannel: { communityId },
          ruleId: { not: null },
        },
        _count: true,
      }),
    ]);

    return {
      totalMessages,
      successCount,
      failedCount,
      successRate: totalMessages > 0 ? (successCount / totalMessages) * 100 : 0,
      ruleUsage: ruleUsage.map((r) => ({
        ruleId: r.ruleId,
        count: r._count,
      })),
    };
  }
}

// Singleton instance
export const routingEngine = new RoutingEngine();
