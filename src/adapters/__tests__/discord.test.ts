import { describe, it, expect } from 'vitest';
import { DiscordAdapter } from '../discord';

describe('DiscordAdapter', () => {
  it('should create an instance with correct realm type', () => {
    const adapter = new DiscordAdapter('test-token');
    expect(adapter.realmType).toBe('discord');
  });

  it('should successfully send a message', async () => {
    const adapter = new DiscordAdapter('test-token');
    const result = await adapter.sendMessage({
      channelId: '123456',
      content: 'Test message',
    });

    expect(result.success).toBe(true);
    expect(result.externalMessageId).toBeDefined();
    expect(result.externalMessageId).toMatch(/^discord_/);
  });

  it('should include metadata in message params', async () => {
    const adapter = new DiscordAdapter('test-token');
    const result = await adapter.sendMessage({
      channelId: '123456',
      content: 'Test message',
      metadata: { source: 'test' },
    });

    expect(result.success).toBe(true);
  });

  it('should validate config object', () => {
    const adapter = new DiscordAdapter('test-token');
    expect(adapter.validateConfig({ token: 'test' })).toBe(true);
    expect(adapter.validateConfig(null as any)).toBe(false);
  });
});
