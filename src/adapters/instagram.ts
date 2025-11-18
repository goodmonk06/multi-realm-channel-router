import { BaseChannelAdapter } from './base';
import { SendMessageParams, SendMessageResult, RealmType } from '../types';

/**
 * Instagram channel adapter (stub implementation)
 * In production, this would use Instagram Graph API
 */
export class InstagramAdapter extends BaseChannelAdapter {
  realmType: RealmType = 'instagram';

  constructor(private accessToken?: string) {
    super();
  }

  async sendMessage(params: SendMessageParams): Promise<SendMessageResult> {
    try {
      this.log('Sending message to Instagram', {
        channelId: params.channelId,
        contentLength: params.content.length,
      });

      // STUB: Simulate API call
      // In production, would use Instagram Graph API:
      // const response = await fetch(
      //   `https://graph.instagram.com/v18.0/${params.channelId}/messages`,
      //   {
      //     method: 'POST',
      //     headers: {
      //       'Content-Type': 'application/json',
      //     },
      //     body: JSON.stringify({
      //       recipient: { id: params.channelId },
      //       message: { text: params.content },
      //       access_token: this.accessToken,
      //     }),
      //   }
      // );

      await this.simulateDelay(180);

      const mockMessageId = `ig_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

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
