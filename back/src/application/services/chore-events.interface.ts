import { ChoreStatusValue } from '../../domain/value-objects/chore-status.value-object';

export const CHORE_EVENTS = Symbol('CHORE_EVENTS');

export interface ChoreReminderView {
  remindAt: Date;
  notifyBeforeMinutes: number;
}

export interface ChoreEventData {
  id: string;
  householdId: string;
  createdById: string;
  assignedToId: string;
  name: string;
  description: string;
  status: ChoreStatusValue;
  dueDate: Date;
  tags: string[];
  reminder: ChoreReminderView | null;
  createdAt: Date;
}

export type ChoreEvent =
  | { type: 'created'; householdId: string; chore: ChoreEventData }
  | { type: 'updated'; householdId: string; chore: ChoreEventData }
  | { type: 'deleted'; householdId: string; choreId: string };

export type ChoreEventListener = (event: ChoreEvent) => void;

export interface ChoreEventsInterface {
  publish(event: ChoreEvent): void;
  subscribe(householdId: string, listener: ChoreEventListener): () => void;
}
