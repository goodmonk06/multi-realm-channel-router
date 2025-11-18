import { BaseChannelAdapter } from './base';
import { SendMessageParams, SendMessageResult, RealmType } from '../types';

/**
 * Discord channel adapter (stub implementation)
 * In production, this would use the Discord.js library or Discord API
 */
export class DiscordAdapter extends BaseChannelAdapter {
  realmType: RealmType = 'discord';

  constructor(private botToken?: string) {
    super();
  }

  async sendMessage(params: SendMessageParams): Promise<SendMessageResult> {
    try {
      this.log('Sending message to Discord', {
        channelId: params.channelId,
        contentLength: params.content.length,
      });

      // STUB: Simulate API call
      // In production, would use Discord API:
      // const response = await fetch(`https://discord.com/api/v10/channels/${params.channelId}/messages`, {
      //   method: 'POST',
      //   headers: {
      //     'Authorization': `Bot ${this.botToken}`,
      //     'Content-Type': 'application/json',
      //   },
      //   body: JSON.stringify({ content: params.content }),
      // });

      await this.simulateDelay(100);

      const mockMessageId = `discord_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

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
