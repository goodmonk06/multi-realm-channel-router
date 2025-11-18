import { describe, it, expect, beforeEach } from 'vitest';
import { RoutingEngine } from '../routing-engine';
import { RouteContext, RoutingCriteria } from '../../types';

describe('RoutingEngine', () => {
  let engine: RoutingEngine;

  beforeEach(() => {
    engine = new RoutingEngine();
  });

  describe('evaluateCriteria', () => {
    it('should match when purpose matches', () => {
      const criteria: RoutingCriteria = { purpose: 'announcement' };
      const context: RouteContext = {
        communityId: 'test-community',
        purpose: 'announcement',
        content: 'Test',
      };

      // Access private method for testing via type assertion
      const result = (engine as any).evaluateCriteria(criteria, context);
      expect(result).toBe(true);
    });

    it('should not match when purpose differs', () => {
      const criteria: RoutingCriteria = { purpose: 'announcement' };
      const context: RouteContext = {
        communityId: 'test-community',
        purpose: 'notification',
        content: 'Test',
      };

      const result = (engine as any).evaluateCriteria(criteria, context);
      expect(result).toBe(false);
    });

    it('should match when audienceType matches', () => {
      const criteria: RoutingCriteria = {
        purpose: 'notification',
        audienceType: 'members',
      };
      const context: RouteContext = {
        communityId: 'test-community',
        purpose: 'notification',
        content: 'Test',
        audienceHints: { audienceType: 'members' },
      };

      const result = (engine as any).evaluateCriteria(criteria, context);
      expect(result).toBe(true);
    });

    it('should match when tags overlap', () => {
      const criteria: RoutingCriteria = {
        tags: ['urgent', 'important'],
      };
      const context: RouteContext = {
        communityId: 'test-community',
        content: 'Test',
        audienceHints: { tags: ['urgent', 'news'] },
      };

      const result = (engine as any).evaluateCriteria(criteria, context);
      expect(result).toBe(true);
    });

    it('should match when custom fields match', () => {
      const criteria: RoutingCriteria = {
        customFields: { region: 'us-west', tier: 'premium' },
      };
      const context: RouteContext = {
        communityId: 'test-community',
        content: 'Test',
        metadata: { region: 'us-west', tier: 'premium' },
      };

      const result = (engine as any).evaluateCriteria(criteria, context);
      expect(result).toBe(true);
    });

    it('should match empty criteria (fallback rule)', () => {
      const criteria: RoutingCriteria = {};
      const context: RouteContext = {
        communityId: 'test-community',
        content: 'Test',
      };

      const result = (engine as any).evaluateCriteria(criteria, context);
      expect(result).toBe(true);
    });
  });
});
