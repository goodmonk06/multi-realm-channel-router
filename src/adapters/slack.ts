import { BaseChannelAdapter } from './base';
import { SendMessageParams, SendMessageResult, RealmType } from '../types';

/**
 * Slack channel adapter (stub implementation)
 * In production, this would use @slack/web-api
 */
export class SlackAdapter extends BaseChannelAdapter {
  realmType: RealmType = 'slack';

  constructor(private botToken?: string) {
    super();
  }

  async sendMessage(params: SendMessageParams): Promise<SendMessageResult> {
    try {
      this.log('Sending message to Slack', {
        channelId: params.channelId,
        contentLength: params.content.length,
      });

      // STUB: Simulate API call
      // In production, would use Slack Web API:
      // const client = new WebClient(this.botToken);
      // const result = await client.chat.postMessage({
      //   channel: params.channelId,
      //   text: params.content,
      // });

      await this.simulateDelay(120);

      const mockTimestamp = `${Date.now() / 1000}`;

      this.log('Message sent successfully', { ts: mockTimestamp });

      return {
        success: true,
        externalMessageId: mockTimestamp,
      };
    } catch (error) {
      return this.handleError(error);
    }
  }

  private async simulateDelay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
