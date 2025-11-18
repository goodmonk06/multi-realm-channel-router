import { ChannelAdapter, RealmType } from '../types';
import { DiscordAdapter } from './discord';
import { SlackAdapter } from './slack';
import { LineAdapter } from './line';
import { InstagramAdapter } from './instagram';
import { OtherAdapter } from './other';
import { env } from '../config/env';

/**
 * Adapter registry/factory
 * Creates and manages channel adapter instances
 */
class AdapterRegistry {
  private adapters: Map<RealmType, ChannelAdapter>;

  constructor() {
    this.adapters = new Map();
    this.initializeAdapters();
  }

  private initializeAdapters(): void {
    // Initialize all adapters with their respective tokens from environment
    this.adapters.set('discord', new DiscordAdapter(env.DISCORD_BOT_TOKEN));
    this.adapters.set('slack', new SlackAdapter(env.SLACK_BOT_TOKEN));
    this.adapters.set('line', new LineAdapter(env.LINE_CHANNEL_ACCESS_TOKEN));
    this.adapters.set('instagram', new InstagramAdapter(env.INSTAGRAM_ACCESS_TOKEN));
    this.adapters.set('other', new OtherAdapter());
  }

  /**
   * Get adapter for a specific realm type
   */
  getAdapter(realmType: RealmType): ChannelAdapter {
    const adapter = this.adapters.get(realmType);
    if (!adapter) {
      throw new Error(`No adapter found for realm type: ${realmType}`);
    }
    return adapter;
  }

  /**
   * Check if an adapter exists for a realm type
   */
  hasAdapter(realmType: RealmType): boolean {
    return this.adapters.has(realmType);
  }

  /**
   * Get all available realm types
   */
  getAvailableRealmTypes(): RealmType[] {
    return Array.from(this.adapters.keys());
  }
}

// Singleton instance
export const adapterRegistry = new AdapterRegistry();

// Export adapters for testing
export { DiscordAdapter, SlackAdapter, LineAdapter, InstagramAdapter, OtherAdapter };
