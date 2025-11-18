import { describe, it, expect } from 'vitest';
import { adapterRegistry } from '../index';
import { RealmType } from '../../types';

describe('AdapterRegistry', () => {
  it('should have adapters for all realm types', () => {
    const realmTypes: RealmType[] = ['discord', 'slack', 'line', 'instagram', 'other'];

    realmTypes.forEach((type) => {
      expect(adapterRegistry.hasAdapter(type)).toBe(true);
    });
  });

  it('should return correct adapter for each realm type', () => {
    const discordAdapter = adapterRegistry.getAdapter('discord');
    expect(discordAdapter.realmType).toBe('discord');

    const slackAdapter = adapterRegistry.getAdapter('slack');
    expect(slackAdapter.realmType).toBe('slack');

    const lineAdapter = adapterRegistry.getAdapter('line');
    expect(lineAdapter.realmType).toBe('line');
  });

  it('should list all available realm types', () => {
    const types = adapterRegistry.getAvailableRealmTypes();
    expect(types).toContain('discord');
    expect(types).toContain('slack');
    expect(types).toContain('line');
    expect(types).toContain('instagram');
    expect(types).toContain('other');
  });

  it('should allow sending messages through registry', async () => {
    const adapter = adapterRegistry.getAdapter('discord');
    const result = await adapter.sendMessage({
      channelId: 'test-123',
      content: 'Hello from registry test',
    });

    expect(result.success).toBe(true);
  });
});
