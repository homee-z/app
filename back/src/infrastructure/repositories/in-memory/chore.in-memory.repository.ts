import { ChoreEntity } from '../../../domain/entities/chore.entity';
import { ChoreStatus } from '../../../domain/value-objects/chore-status.value-object';
import { ChoreRepositoryInterface } from '../../../application/repositories/chore.repository.interface';

const clone = (chore: ChoreEntity): ChoreEntity =>
  new ChoreEntity({
    id: chore.id,
    householdId: chore.householdId,
    createdById: chore.createdById,
    assignedToId: chore.assignedToId,
    name: chore.name,
    description: chore.description,
    status: new ChoreStatus(chore.status.value),
    dueDate: new Date(chore.dueDate),
    tags: [...chore.tags],
    reminderId: chore.reminderId,
    createdAt: new Date(chore.createdAt),
  });

export class ChoreInMemoryRepository implements ChoreRepositoryInterface {
  private chores: ChoreEntity[] = [];

  async save(chore: ChoreEntity) {
    this.chores.push(clone(chore));
  }

  async findById(id: string) {
    const found = this.chores.find((c) => c.id === id);
    return found ? clone(found) : null;
  }

  async findByHousehold(householdId: string) {
    return this.chores
      .filter((c) => c.householdId === householdId)
      .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())
      .map(clone);
  }

  async update(chore: ChoreEntity) {
    const index = this.chores.findIndex((c) => c.id === chore.id);
    if (index !== -1) {
      this.chores[index] = clone(chore);
    }
  }

  async delete(id: string) {
    this.chores = this.chores.filter((c) => c.id !== id);
  }
}
