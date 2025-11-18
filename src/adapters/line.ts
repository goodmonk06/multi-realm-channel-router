import { BaseChannelAdapter } from './base';
import { SendMessageParams, SendMessageResult, RealmType } from '../types';

/**
 * LINE channel adapter (stub implementation)
 * In production, this would use @line/bot-sdk
 */
export class LineAdapter extends BaseChannelAdapter {
  realmType: RealmType = 'line';

  constructor(private channelAccessToken?: string) {
    super();
  }

  async sendMessage(params: SendMessageParams): Promise<SendMessageResult> {
    try {
      this.log('Sending message to LINE', {
        channelId: params.channelId,
        contentLength: params.content.length,
      });

      // STUB: Simulate API call
      // In production, would use LINE Messaging API:
      // const response = await fetch('https://api.line.me/v2/bot/message/push', {
      //   method: 'POST',
      //   headers: {
      //     'Authorization': `Bearer ${this.channelAccessToken}`,
      //     'Content-Type': 'application/json',
      //   },
      //   body: JSON.stringify({
      //     to: params.channelId,
      //     messages: [{ type: 'text', text: params.content }],
      //   }),
      // });

      await this.simulateDelay(150);

      const mockMessageId = `line_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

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
