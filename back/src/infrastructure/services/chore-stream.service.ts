import { Injectable, Logger } from '@nestjs/common';
import {
  ChoreEvent,
  ChoreEventListener,
  ChoreEventsInterface,
} from '../../application/services/chore-events.interface';

@Injectable()
export class ChoreStreamService implements ChoreEventsInterface {
  private readonly logger = new Logger('ChoreStream');
  private readonly listeners = new Map<string, Set<ChoreEventListener>>();

  publish(event: ChoreEvent): void {
    const listeners = this.listeners.get(event.householdId);
    if (!listeners) return;
    for (const listener of listeners) {
      try {
        listener(event);
      } catch (error) {
        this.logger.warn(
          `Envoi SSE impossible : ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }

  subscribe(householdId: string, listener: ChoreEventListener): () => void {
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
