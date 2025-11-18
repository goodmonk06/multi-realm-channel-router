import { describe, it, expect } from 'vitest';
import { SlackAdapter } from '../slack';

describe('SlackAdapter', () => {
  it('should create an instance with correct realm type', () => {
    const adapter = new SlackAdapter('test-token');
    expect(adapter.realmType).toBe('slack');
  });

  it('should successfully send a message', async () => {
    const adapter = new SlackAdapter('test-token');
    const result = await adapter.sendMessage({
      channelId: 'C123456',
      content: 'Test message',
    });

    expect(result.success).toBe(true);
    expect(result.externalMessageId).toBeDefined();
  });

  it('should handle long content', async () => {
    const adapter = new SlackAdapter('test-token');
    const longContent = 'A'.repeat(1000);
    const result = await adapter.sendMessage({
      channelId: 'C123456',
      content: longContent,
    });

    expect(result.success).toBe(true);
  });
});
