import { EventEntity } from '../../domain/entities/event.entity';

export const EVENT_REPOSITORY = Symbol('EVENT_REPOSITORY');

export interface EventRepositoryInterface {
  save(event: EventEntity): Promise<void>;
  findById(id: string): Promise<EventEntity | null>;
  findByHousehold(householdId: string): Promise<EventEntity[]>;
  update(event: EventEntity): Promise<void>;
  delete(id: string): Promise<void>;
}
