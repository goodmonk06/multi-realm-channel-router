import { BaseChannelAdapter } from './base';
import { SendMessageParams, SendMessageResult, RealmType } from '../types';

/**
 * Generic/Other channel adapter (stub implementation)
 * Can be used for custom or unsupported platforms
 */
export class OtherAdapter extends BaseChannelAdapter {
  realmType: RealmType = 'other';

  async sendMessage(params: SendMessageParams): Promise<SendMessageResult> {
    try {
      this.log('Sending message to other/custom channel', {
        channelId: params.channelId,
        contentLength: params.content.length,
      });

      // STUB: For demonstration purposes, just log the message
      await this.simulateDelay(100);

      const mockMessageId = `other_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      this.log('Message sent successfully', { messageId: mockMessageId });

      return {
        success: true,
        externalMessageId: mockMessageId,
      };
    } catch (error) {
      return this.handleError(error);
    }
  }

  private async simulateDelay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
