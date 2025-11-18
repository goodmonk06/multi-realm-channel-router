import { RealmType, MessageStatus } from '@prisma/client';

export { RealmType, MessageStatus };

// Request/Response types for API
export interface RouteMessageRequest {
  communityId: string;
  purpose?: string;
  content: string;
  audienceHints?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export interface RouteMessageResponse {
  success: boolean;
  messageId: string;
  ruleMatched?: {
    key: string;
    description?: string;
  };
  channelInfo?: {
    realmType: RealmType;
    label?: string;
  };
  error?: string;
}

// Routing criteria structure
export interface RoutingCriteria {
  purpose?: string;
  audienceType?: string;
  tags?: string[];
  customFields?: Record<string, unknown>;
}

// Channel adapter interface
export interface ChannelAdapter {
  realmType: RealmType;
  sendMessage(params: SendMessageParams): Promise<SendMessageResult>;
  validateConfig?(config: Record<string, unknown>): boolean;
}

export interface SendMessageParams {
  channelId: string;
  content: string;
  metadata?: Record<string, unknown>;
}

export interface SendMessageResult {
  success: boolean;
  externalMessageId?: string;
  error?: string;
}

// Routing engine types
export interface MatchedRule {
  id: string;
  key: string;
  description?: string;
  targetRealmChannelId: string;
  priority: number;
}

export interface RouteContext {
  communityId: string;
  purpose?: string;
  content: string;
  audienceHints?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}
