import { EventEntity } from '../../../domain/entities/event.entity';
import { EventRepositoryInterface } from '../../../application/repositories/event.repository.interface';

const clone = (event: EventEntity): EventEntity =>
  new EventEntity({
    id: event.id,
    householdId: event.householdId,
    createdById: event.createdById,
    assignedToId: event.assignedToId,
    name: event.name,
    description: event.description,
    startDate: new Date(event.startDate),
    endDate: new Date(event.endDate),
    createdAt: new Date(event.createdAt),
  });

export class EventInMemoryRepository implements EventRepositoryInterface {
  private events: EventEntity[] = [];

  async save(event: EventEntity) {
    this.events.push(clone(event));
  }

  async findById(id: string) {
    const found = this.events.find((e) => e.id === id);
    return found ? clone(found) : null;
  }

  async findByHousehold(householdId: string) {
    return this.events
      .filter((e) => e.householdId === householdId)
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())
      .map(clone);
  }

  async update(event: EventEntity) {
    const index = this.events.findIndex((e) => e.id === event.id);
    if (index !== -1) {
      this.events[index] = clone(event);
    }
  }

  async delete(id: string) {
    this.events = this.events.filter((e) => e.id !== id);
  }
}
