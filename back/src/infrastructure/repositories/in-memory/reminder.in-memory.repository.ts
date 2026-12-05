import { ReminderEntity } from '../../../domain/entities/reminder.entity';
import { ReminderRepositoryInterface } from '../../../application/repositories/reminder.repository.interface';

const clone = (reminder: ReminderEntity): ReminderEntity =>
  new ReminderEntity({
    id: reminder.id,
    householdId: reminder.householdId,
    createdById: reminder.createdById,
    title: reminder.title,
    remindAt: new Date(reminder.remindAt),
    recurrence: reminder.recurrence,
    recipientIds: [...reminder.recipientIds],
    notifyBeforeMinutes: reminder.notifyBeforeMinutes,
    isPaused: reminder.isPaused,
    isCompleted: reminder.isCompleted,
    lastSentAt: reminder.lastSentAt ? new Date(reminder.lastSentAt) : null,
    createdAt: new Date(reminder.createdAt),
  });

export class ReminderInMemoryRepository implements ReminderRepositoryInterface {
  private reminders: ReminderEntity[] = [];

  async save(reminder: ReminderEntity) {
    this.reminders.push(clone(reminder));
  }

  async findById(id: string) {
    const found = this.reminders.find((r) => r.id === id);
    return found ? clone(found) : null;
  }

  async findByHousehold(householdId: string) {
    return this.reminders
      .filter((r) => r.householdId === householdId)
      .sort(
        (a, b) =>
          Number(a.isCompleted) - Number(b.isCompleted) ||
          a.remindAt.getTime() - b.remindAt.getTime(),
      )
      .map(clone);
  }

  async findDue(now: Date, limit: number) {
    return this.reminders
      .filter((r) => r.isDue(now))
      .sort((a, b) => a.remindAt.getTime() - b.remindAt.getTime())
      .slice(0, limit)
      .map(clone);
  }

  async update(reminder: ReminderEntity) {
    const index = this.reminders.findIndex((r) => r.id === reminder.id);
    if (index !== -1) {
      this.reminders[index] = clone(reminder);
    }
  }

  async delete(id: string) {
    this.reminders = this.reminders.filter((r) => r.id !== id);
  }
}
