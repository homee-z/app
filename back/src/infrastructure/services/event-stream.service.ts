import { Injectable, Logger } from '@nestjs/common';
import {
  EventChange,
  EventChangeListener,
  EventChangesInterface,
} from '../../application/services/event-changes.interface';

@Injectable()
export class EventStreamService implements EventChangesInterface {
  private readonly logger = new Logger('EventStream');
  private readonly listeners = new Map<string, Set<EventChangeListener>>();

  publish(change: EventChange): void {
    const listeners = this.listeners.get(change.householdId);
    if (!listeners) return;
    for (const listener of listeners) {
      try {
        listener(change);
      } catch (error) {
        this.logger.warn(
          `Envoi SSE impossible : ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }

  subscribe(householdId: string, listener: EventChangeListener): () => void {
    const listeners = this.listeners.get(householdId) ?? new Set();
    listeners.add(listener);
    this.listeners.set(householdId, listeners);

    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) this.listeners.delete(householdId);
    };
  }

  listenerCount(householdId: string): number {
    return this.listeners.get(householdId)?.size ?? 0;
  }
}
