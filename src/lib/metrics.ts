interface MetricLabels {
  [key: string]: string | number;
}

interface Metric {
  name: string;
  type: 'counter' | 'gauge' | 'histogram';
  value: number;
  labels?: MetricLabels;
  timestamp: Date;
}

class MetricsCollector {
  private metrics: Metric[] = [];
  private counters: Map<string, number> = new Map();
  private gauges: Map<string, number> = new Map();

  /**
   * Increment a counter metric
   */
  incrementCounter(name: string, labels?: MetricLabels, value: number = 1) {
    const key = this.getMetricKey(name, labels);
    const current = this.counters.get(key) || 0;
    this.counters.set(key, current + value);

    this.recordMetric({
      name,
      type: 'counter',
      value: current + value,
      labels,
      timestamp: new Date(),
    });
  }

  /**
   * Set a gauge metric (absolute value)
   */
  setGauge(name: string, value: number, labels?: MetricLabels) {
    const key = this.getMetricKey(name, labels);
    this.gauges.set(key, value);

    this.recordMetric({
      name,
      type: 'gauge',
      value,
      labels,
      timestamp: new Date(),
    });
  }

  /**
   * Record a histogram value (timing, size, etc)
   */
  recordHistogram(name: string, value: number, labels?: MetricLabels) {
    this.recordMetric({
      name,
      type: 'histogram',
      value,
      labels,
      timestamp: new Date(),
    });
  }

  /**
   * Measure execution time of an async function
   */
  async measureAsync<T>(name: string, fn: () => Promise<T>, labels?: MetricLabels): Promise<T> {
    const start = Date.now();
    try {
      const result = await fn();
      const duration = Date.now() - start;
      this.recordHistogram(name, duration, { ...labels, status: 'success' });
      return result;
    } catch (error) {
      const duration = Date.now() - start;
      this.recordHistogram(name, duration, { ...labels, status: 'error' });
      throw error;
    }
  }

  /**
   * Get all recorded metrics
   */
  getMetrics(): Metric[] {
    return [...this.metrics];
  }

  /**
   * Get counter value
   */
  getCounter(name: string, labels?: MetricLabels): number {
    const key = this.getMetricKey(name, labels);
    return this.counters.get(key) || 0;
  }

  /**
   * Get gauge value
   */
  getGauge(name: string, labels?: MetricLabels): number {
    const key = this.getMetricKey(name, labels);
    return this.gauges.get(key) || 0;
  }

  /**
   * Clear all metrics (useful for testing)
   */
  clear() {
    this.metrics = [];
    this.counters.clear();
    this.gauges.clear();
  }

  private recordMetric(metric: Metric) {
    this.metrics.push(metric);

    // Keep only last 1000 metrics to avoid memory issues
    if (this.metrics.length > 1000) {
      this.metrics = this.metrics.slice(-1000);
    }
  }

  private getMetricKey(name: string, labels?: MetricLabels): string {
    if (!labels) return name;
    const labelStr = Object.entries(labels)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join(',');
    return `${name}{${labelStr}}`;
  }
}

export const metrics = new MetricsCollector();

// Export common metric names as constants
export const METRICS = {
  MESSAGES_ROUTED: 'messages_routed_total',
  ROUTING_DURATION: 'routing_duration_ms',
  ADAPTER_CALLS: 'adapter_calls_total',
  ADAPTER_ERRORS: 'adapter_errors_total',
  RULES_EVALUATED: 'rules_evaluated_total',
  API_REQUESTS: 'api_requests_total',
  API_DURATION: 'api_duration_ms',
} as const;
