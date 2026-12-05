import { ReminderEntity } from '../../domain/entities/reminder.entity';

export const REMINDER_REPOSITORY = Symbol('REMINDER_REPOSITORY');

export interface ReminderRepositoryInterface {
  save(reminder: ReminderEntity): Promise<void>;
  findById(id: string): Promise<ReminderEntity | null>;
  findByHousehold(householdId: string): Promise<ReminderEntity[]>;
  // Rappels non terminés dont l'échéance est passée, les plus anciens d'abord.
  findDue(now: Date, limit: number): Promise<ReminderEntity[]>;
  update(reminder: ReminderEntity): Promise<void>;
  delete(id: string): Promise<void>;
}
