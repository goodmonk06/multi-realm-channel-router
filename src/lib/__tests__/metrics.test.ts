import { describe, it, expect, beforeEach } from 'vitest';
import { MetricsCollector } from '../metrics';

describe('MetricsCollector', () => {
  let metrics: MetricsCollector;

  beforeEach(() => {
    metrics = new MetricsCollector();
  });

  describe('counters', () => {
    it('should increment counter', () => {
      metrics.incrementCounter('test_counter');
      expect(metrics.getCounter('test_counter')).toBe(1);

      metrics.incrementCounter('test_counter');
      expect(metrics.getCounter('test_counter')).toBe(2);
    });

    it('should increment counter by custom value', () => {
      metrics.incrementCounter('test_counter', undefined, 5);
      expect(metrics.getCounter('test_counter')).toBe(5);
    });

    it('should handle counters with labels', () => {
      metrics.incrementCounter('requests', { method: 'GET', status: '200' });
      metrics.incrementCounter('requests', { method: 'POST', status: '201' });

      expect(metrics.getCounter('requests', { method: 'GET', status: '200' })).toBe(1);
      expect(metrics.getCounter('requests', { method: 'POST', status: '201' })).toBe(1);
    });
  });

  describe('gauges', () => {
    it('should set gauge value', () => {
      metrics.setGauge('queue_size', 10);
      expect(metrics.getGauge('queue_size')).toBe(10);

      metrics.setGauge('queue_size', 15);
      expect(metrics.getGauge('queue_size')).toBe(15);
    });

    it('should handle gauges with labels', () => {
      metrics.setGauge('queue_size', 10, { queue: 'high_priority' });
      metrics.setGauge('queue_size', 20, { queue: 'low_priority' });

      expect(metrics.getGauge('queue_size', { queue: 'high_priority' })).toBe(10);
      expect(metrics.getGauge('queue_size', { queue: 'low_priority' })).toBe(20);
    });
  });

  describe('histograms', () => {
    it('should record histogram values', () => {
      metrics.recordHistogram('request_duration', 100);
      metrics.recordHistogram('request_duration', 200);

      const allMetrics = metrics.getMetrics();
      const histogramMetrics = allMetrics.filter((m) => m.name === 'request_duration');

      expect(histogramMetrics).toHaveLength(2);
      expect(histogramMetrics[0].value).toBe(100);
      expect(histogramMetrics[1].value).toBe(200);
    });
  });

  describe('measureAsync', () => {
    it('should measure async function execution time', async () => {
      const slowFn = async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return 'result';
      };

      const result = await metrics.measureAsync('slow_fn_duration', slowFn);

      expect(result).toBe('result');

      const allMetrics = metrics.getMetrics();
      const durationMetrics = allMetrics.filter((m) => m.name === 'slow_fn_duration');

      expect(durationMetrics).toHaveLength(1);
      expect(durationMetrics[0].value).toBeGreaterThan(5);
    });

    it('should record failure status on error', async () => {
      const failingFn = async () => {
        throw new Error('Test error');
      };

      await expect(metrics.measureAsync('failing_fn', failingFn)).rejects.toThrow('Test error');

      const allMetrics = metrics.getMetrics();
      const durationMetrics = allMetrics.filter((m) => m.name === 'failing_fn');

      expect(durationMetrics[0].labels?.status).toBe('error');
    });
  });

  describe('clear', () => {
    it('should clear all metrics', () => {
      metrics.incrementCounter('counter1');
      metrics.setGauge('gauge1', 100);

      expect(metrics.getMetrics()).toHaveLength(2);

      metrics.clear();

      expect(metrics.getMetrics()).toHaveLength(0);
      expect(metrics.getCounter('counter1')).toBe(0);
      expect(metrics.getGauge('gauge1')).toBe(0);
    });
  });
});
