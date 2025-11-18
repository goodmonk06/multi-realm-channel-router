import { ChannelAdapter, SendMessageParams, SendMessageResult, RealmType } from '../types';

/**
 * Base abstract class for channel adapters
 * Provides common functionality and structure for all channel implementations
 */
export abstract class BaseChannelAdapter implements ChannelAdapter {
  abstract realmType: RealmType;

  abstract sendMessage(params: SendMessageParams): Promise<SendMessageResult>;

  /**
   * Validates adapter configuration
   * Override this method for custom validation logic
   */
  validateConfig(config: Record<string, unknown>): boolean {
    return config !== null && typeof config === 'object';
  }

  /**
   * Logs adapter activity (can be overridden for custom logging)
   */
  protected log(message: string, data?: unknown): void {
    console.log(`[${this.realmType.toUpperCase()}] ${message}`, data || '');
  }

  /**
   * Handles errors consistently across adapters
   */
  protected handleError(error: unknown): SendMessageResult {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    this.log('Error sending message:', errorMessage);
    return {
      success: false,
      error: errorMessage,
    };
  }
}
