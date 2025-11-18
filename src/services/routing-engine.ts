import { prisma } from '../config/database';
import { adapterRegistry } from '../adapters';
import { RouteContext, MatchedRule, RoutingCriteria } from '../types';
import { MessageStatus } from '@prisma/client';
import { logger } from '../lib/logger';
import { metrics, METRICS } from '../lib/metrics';
import {
  eventBus,
  createEvent,
  MessageRoutedEvent,
  RuleMatchedEvent,
  AdapterFailedEvent,
} from '../lib/events';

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
    logger.debug('Finding matching rule', { communityId: context.communityId, purpose: context.purpose });

    const rules = await prisma.routingRule.findMany({
      where: {
        communityId: context.communityId,
        isActive: true,
      },
      orderBy: {
        priority: 'desc', // Higher priority first
      },
    });

    metrics.setGauge('active_rules_count', rules.length, { communityId: context.communityId });

    for (const rule of rules) {
      const criteria = rule.criteriaJson as RoutingCriteria;
      metrics.incrementCounter(METRICS.RULES_EVALUATED, { ruleId: rule.id });

      if (this.evaluateCriteria(criteria, context)) {
        const matchedRule = {
          id: rule.id,
          key: rule.key,
          description: rule.description ?? undefined,
          targetRealmChannelId: rule.targetRealmChannelId,
          priority: rule.priority,
        };

        logger.info('Rule matched', { ruleId: rule.id, ruleKey: rule.key, priority: rule.priority });

        // Emit rule matched event
        await eventBus.emit(
          createEvent<RuleMatchedEvent>('rule.matched', {
            ruleId: rule.id,
            ruleKey: rule.key,
            communityId: context.communityId,
            priority: rule.priority,
            criteria,
          })
        );

        return matchedRule;
      }
    }

    logger.warn('No matching rule found', { communityId: context.communityId });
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
    const startTime = Date.now();

    return metrics.measureAsync(METRICS.ROUTING_DURATION, async () => {
      try {
        logger.info('Routing message', {
          communityId: context.communityId,
          purpose: context.purpose,
          contentLength: context.content.length,
        });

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
        metrics.incrementCounter(METRICS.ADAPTER_CALLS, { realmType: realmChannel.realmType });

        // Send the message
        const adapterStartTime = Date.now();
        const result = await adapter.sendMessage({
          channelId: realmChannel.externalChannelId,
          content: context.content,
          metadata: context.metadata,
        });
        const adapterDuration = Date.now() - adapterStartTime;

        const processingTime = Date.now() - startTime;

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
            processingTime,
            externalId: result.externalMessageId,
          },
        });

        // Update channel health
        if (result.success) {
          await prisma.realmChannel.update({
            where: { id: realmChannel.id },
            data: {
              lastSuccessfulSend: new Date(),
              errorCount: 0,
            },
          });
        } else {
          await prisma.realmChannel.update({
            where: { id: realmChannel.id },
            data: {
              errorCount: { increment: 1 },
            },
          });
        }

        // Emit events
        await eventBus.emit(
          createEvent<MessageRoutedEvent>('message.routed', {
            messageId: log.id,
            communityId: context.communityId,
            ruleId: matchedRule.id,
            channelId: realmChannel.id,
            realmType: realmChannel.realmType,
            content: context.content,
            status: result.success ? MessageStatus.success : MessageStatus.failed,
          })
        );

        if (!result.success) {
          logger.error('Message routing failed', undefined, {
            error: result.error,
            ruleId: matchedRule.id,
            channelId: realmChannel.id,
          });

          await eventBus.emit(
            createEvent<AdapterFailedEvent>('adapter.failed', {
              realmType: realmChannel.realmType,
              channelId: realmChannel.externalChannelId,
              error: result.error || 'Unknown error',
              retryCount: 0,
            })
          );

          metrics.incrementCounter(METRICS.ADAPTER_ERRORS, { realmType: realmChannel.realmType });

          return {
            success: false,
            logId: log.id,
            matchedRule,
            error: result.error,
          };
        }

        metrics.incrementCounter(METRICS.MESSAGES_ROUTED, {
          communityId: context.communityId,
          realmType: realmChannel.realmType,
          status: 'success',
        });

        logger.info('Message routed successfully', {
          messageId: log.id,
          ruleId: matchedRule.id,
          realmType: realmChannel.realmType,
          processingTime,
        });

        return {
          success: true,
          logId: log.id,
          matchedRule,
        };
      } catch (error) {
        // Log the error
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';

        logger.error('Routing engine error', error, { communityId: context.communityId });

        metrics.incrementCounter(METRICS.MESSAGES_ROUTED, {
          communityId: context.communityId,
          status: 'error',
        });

        // Try to create an error log even if matching failed
        const log = await prisma.routedMessageLog.create({
          data: {
            ruleId: null,
            realmChannelId: context.metadata?.fallbackChannelId as string | undefined || '',
            payloadJson: { context },
            status: MessageStatus.failed,
            errorMessage,
            processingTime: Date.now() - startTime,
          },
        }).catch(() => null);

        return {
          success: false,
          logId: log?.id || 'error',
          error: errorMessage,
        };
      }
    });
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
