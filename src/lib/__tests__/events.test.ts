import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { EventBus, createEvent, MessageRoutedEvent } from '../events';

describe('EventBus', () => {
  let eventBus: EventBus;

  beforeEach(() => {
    eventBus = new EventBus();
  });

  afterEach(() => {
    eventBus.clear();
  });

  it('should register event handlers', () => {
    const handler = vi.fn();
    eventBus.on('test.event', handler);

    expect(eventBus.getHandlerCount('test.event')).toBe(1);
  });

  it('should emit events to registered handlers', async () => {
    const handler = vi.fn();
    eventBus.on('test.event', handler);

    const event = { type: 'test.event', timestamp: new Date(), data: { foo: 'bar' } };
    await eventBus.emit(event);

    expect(handler).toHaveBeenCalledWith(event);
  });

  it('should call multiple handlers for the same event', async () => {
    const handler1 = vi.fn();
    const handler2 = vi.fn();

    eventBus.on('test.event', handler1);
    eventBus.on('test.event', handler2);

    const event = { type: 'test.event', timestamp: new Date(), data: {} };
    await eventBus.emit(event);

    expect(handler1).toHaveBeenCalled();
    expect(handler2).toHaveBeenCalled();
  });

  it('should unsubscribe handlers', async () => {
    const handler = vi.fn();
    const unsubscribe = eventBus.on('test.event', handler);

    unsubscribe();

    const event = { type: 'test.event', timestamp: new Date(), data: {} };
    await eventBus.emit(event);

    expect(handler).not.toHaveBeenCalled();
  });

  it('should handle errors in handlers gracefully', async () => {
    const errorHandler = vi.fn(() => {
      throw new Error('Handler error');
    });
    const normalHandler = vi.fn();

    eventBus.on('test.event', errorHandler);
    eventBus.on('test.event', normalHandler);

    const event = { type: 'test.event', timestamp: new Date(), data: {} };
    await eventBus.emit(event);

    expect(errorHandler).toHaveBeenCalled();
    expect(normalHandler).toHaveBeenCalled(); // Should still execute despite error
  });

  it('should clear all handlers', () => {
    eventBus.on('event1', vi.fn());
    eventBus.on('event2', vi.fn());

    expect(eventBus.getHandlerCount('event1')).toBe(1);
    expect(eventBus.getHandlerCount('event2')).toBe(1);

    eventBus.clear();

    expect(eventBus.getHandlerCount('event1')).toBe(0);
    expect(eventBus.getHandlerCount('event2')).toBe(0);
  });

  it('should clear handlers for specific event type', () => {
    eventBus.on('event1', vi.fn());
    eventBus.on('event2', vi.fn());

    eventBus.clearEventType('event1');

    expect(eventBus.getHandlerCount('event1')).toBe(0);
    expect(eventBus.getHandlerCount('event2')).toBe(1);
  });
});

describe('createEvent', () => {
  it('should create event with automatic timestamp', () => {
    const event = createEvent<MessageRoutedEvent>('message.routed', {
      messageId: 'test-123',
      communityId: 'comm-1',
      channelId: 'ch-1',
      realmType: 'discord',
      content: 'test',
      status: 'success',
    });

    expect(event.type).toBe('message.routed');
    expect(event.timestamp).toBeInstanceOf(Date);
    expect(event.data.messageId).toBe('test-123');
  });
});
