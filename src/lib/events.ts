import { RealmType, MessageStatus } from '@prisma/client';
import { logger } from './logger';

/**
 * Base interface for all domain events
 */
export interface DomainEvent {
  type: string;
  timestamp: Date;
  data: unknown;
}

/**
 * Message routed event - fired when a message is successfully routed
 */
export interface MessageRoutedEvent extends DomainEvent {
  type: 'message.routed';
  data: {
    messageId: string;
    communityId: string;
    ruleId?: string;
    channelId: string;
    realmType: RealmType;
    content: string;
    status: MessageStatus;
  };
}

/**
 * Rule matched event - fired when a routing rule matches
 */
export interface RuleMatchedEvent extends DomainEvent {
  type: 'rule.matched';
  data: {
    ruleId: string;
    ruleKey: string;
    communityId: string;
    priority: number;
    criteria: unknown;
  };
}

/**
 * Adapter failed event - fired when an adapter fails to send
 */
export interface AdapterFailedEvent extends DomainEvent {
  type: 'adapter.failed';
  data: {
    realmType: RealmType;
    channelId: string;
    error: string;
    retryCount: number;
  };
}

/**
 * Channel health changed event - fired when channel status changes
 */
export interface ChannelHealthChangedEvent extends DomainEvent {
  type: 'channel.health_changed';
  data: {
    channelId: string;
    realmType: RealmType;
    oldStatus: string;
    newStatus: string;
    errorCount: number;
  };
}

/**
 * Batch job completed event
 */
export interface BatchJobCompletedEvent extends DomainEvent {
  type: 'batch.completed';
  data: {
    jobId: string;
    communityId: string;
    totalMessages: number;
    successCount: number;
    failedCount: number;
    duration: number;
  };
}

/**
 * Template used event - fired when a template is used
 */
export interface TemplateUsedEvent extends DomainEvent {
  type: 'template.used';
  data: {
    templateId: string;
    templateName: string;
    communityId: string;
    variables: Record<string, unknown>;
  };
}

/**
 * Webhook triggered event
 */
export interface WebhookTriggeredEvent extends DomainEvent {
  type: 'webhook.triggered';
  data: {
    webhookId: string;
    eventType: string;
    url: string;
    status: 'success' | 'failed';
  };
}

/**
 * Union type of all possible events
 */
export type AppEvent =
  | MessageRoutedEvent
  | RuleMatchedEvent
  | AdapterFailedEvent
  | ChannelHealthChangedEvent
  | BatchJobCompletedEvent
  | TemplateUsedEvent
  | WebhookTriggeredEvent;

/**
 * Event handler function type
 */
export type EventHandler<T extends DomainEvent = DomainEvent> = (event: T) => void | Promise<void>;

/**
 * Event bus for pub/sub pattern
 */
class EventBus {
  private handlers: Map<string, EventHandler[]> = new Map();

  /**
   * Subscribe to an event type
   */
  on<T extends DomainEvent>(eventType: string, handler: EventHandler<T>) {
    const handlers = this.handlers.get(eventType) || [];
    handlers.push(handler as EventHandler);
    this.handlers.set(eventType, handlers);

    logger.debug('Event handler registered', { eventType, handlerCount: handlers.length });

    // Return unsubscribe function
    return () => {
      const currentHandlers = this.handlers.get(eventType) || [];
      const index = currentHandlers.indexOf(handler as EventHandler);
      if (index > -1) {
        currentHandlers.splice(index, 1);
        this.handlers.set(eventType, currentHandlers);
        logger.debug('Event handler unregistered', { eventType });
      }
    };
  }

  /**
   * Emit an event to all subscribers
   */
  async emit<T extends DomainEvent>(event: T): Promise<void> {
    const handlers = this.handlers.get(event.type) || [];

    logger.info('Event emitted', {
      eventType: event.type,
      handlerCount: handlers.length,
      timestamp: event.timestamp,
    });

    // Execute all handlers in parallel
    const promises = handlers.map(async (handler) => {
      try {
        await handler(event);
      } catch (error) {
        logger.error('Event handler error', error, {
          eventType: event.type,
          handler: handler.name,
        });
      }
    });

    await Promise.allSettled(promises);
  }

  /**
   * Get count of handlers for an event type
   */
  getHandlerCount(eventType: string): number {
    return (this.handlers.get(eventType) || []).length;
  }

  /**
   * Clear all handlers (useful for testing)
   */
  clear() {
    this.handlers.clear();
    logger.debug('All event handlers cleared');
  }

  /**
   * Clear handlers for a specific event type
   */
  clearEventType(eventType: string) {
    this.handlers.delete(eventType);
    logger.debug('Event handlers cleared', { eventType });
  }
}

// Singleton instance
export const eventBus = new EventBus();

/**
 * Utility function to create events with automatic timestamp
 */
export function createEvent<T extends DomainEvent>(
  type: T['type'],
  data: T['data']
): T {
  return {
    type,
    timestamp: new Date(),
    data,
  } as T;
}
