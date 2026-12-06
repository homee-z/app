export const EVENT_CHANGES = Symbol('EVENT_CHANGES');

export interface EventChangeData {
  id: string;
  householdId: string;
  createdById: string;
  assignedToId: string;
  name: string;
  description: string;
  startDate: Date;
  endDate: Date;
  createdAt: Date;
}

export type EventChange =
  | { type: 'created'; householdId: string; event: EventChangeData }
  | { type: 'updated'; householdId: string; event: EventChangeData }
  | { type: 'deleted'; householdId: string; eventId: string };

export type EventChangeListener = (change: EventChange) => void;

export interface EventChangesInterface {
  publish(change: EventChange): void;
  subscribe(householdId: string, listener: EventChangeListener): () => void;
}
