/**
 * Test data factories for creating test fixtures
 */

import { RealmType, ChannelStatus } from '@prisma/client';

export const factories = {
  realmChannel: (overrides?: any) => ({
    communityId: 'test-community',
    realmType: 'discord' as RealmType,
    externalChannelId: `ch_${Math.random().toString(36).substr(2, 9)}`,
    label: 'Test Channel',
    status: 'active' as ChannelStatus,
    tags: [],
    errorCount: 0,
    ...overrides,
  }),

  routingRule: (overrides?: any) => ({
    communityId: 'test-community',
    key: `rule-${Math.random().toString(36).substr(2, 9)}`,
    description: 'Test routing rule',
    criteriaJson: { purpose: 'test' },
    targetRealmChannelId: 'test-channel-id',
    priority: 50,
    isActive: true,
    version: 1,
    tags: [],
    ...overrides,
  }),

  messageTemplate: (overrides?: any) => ({
    communityId: 'test-community',
    name: `template-${Math.random().toString(36).substr(2, 9)}`,
    description: 'Test template',
    content: 'Hello {{ name }}!',
    variables: ['name'],
    tags: [],
    isActive: true,
    usageCount: 0,
    ...overrides,
  }),

  routeContext: (overrides?: any) => ({
    communityId: 'test-community',
    purpose: 'test',
    content: 'Test message content',
    audienceHints: {},
    metadata: {},
    ...overrides,
  }),

  batchJob: (overrides?: any) => ({
    communityId: 'test-community',
    name: 'Test Batch',
    totalMessages: 10,
    processedCount: 0,
    successCount: 0,
    failedCount: 0,
    status: 'pending' as const,
    ...overrides,
  }),

  webhookEndpoint: (overrides?: any) => ({
    communityId: 'test-community',
    name: `webhook-${Math.random().toString(36).substr(2, 9)}`,
    url: 'https://example.com/webhook',
    eventTypes: ['message.routed'],
    isActive: true,
    failureCount: 0,
    ...overrides,
  }),
};
