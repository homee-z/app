import { randomUUID } from 'crypto';
import {
  CHORE_REMINDER_OFFSETS,
  ChoreEntity,
  InvalidChoreException,
} from '../../../domain/entities/chore.entity';
import { ReminderEntity } from '../../../domain/entities/reminder.entity';
import { ReminderRepositoryInterface } from '../../repositories/reminder.repository.interface';
import {
  ChoreEventData,
  ChoreReminderView,
} from '../../services/chore-events.interface';

export interface ChoreReminderInput {
  remindAt: Date;
  notifyBeforeMinutes: number;
}

export const toChoreData = (
  chore: ChoreEntity,
  reminder: ChoreReminderView | null,
): ChoreEventData => ({
  id: chore.id,
  householdId: chore.householdId,
  createdById: chore.createdById,
  assignedToId: chore.assignedToId,
  name: chore.name,
  description: chore.description,
  status: chore.status.value,
  dueDate: chore.dueDate,
  tags: [...chore.tags],
  reminder,
  createdAt: chore.createdAt,
});

const view = (reminder: ReminderEntity): ChoreReminderView => ({
  remindAt: reminder.remindAt,
  notifyBeforeMinutes: reminder.notifyBeforeMinutes,
});

export class ChoreReminders {
  constructor(
    private readonly reminderRepository: ReminderRepositoryInterface,
    private readonly now: () => Date = () => new Date(),
  ) {}

  public async find(chore: ChoreEntity): Promise<ReminderEntity | null> {
    if (!chore.reminderId) return null;
    const reminder = await this.reminderRepository.findById(chore.reminderId);
    if (!reminder) chore.setReminder(null);
    return reminder;
  }

  public async viewsByHousehold(
    householdId: string,
  ): Promise<Map<string, ChoreReminderView>> {
    const reminders =
      await this.reminderRepository.findByHousehold(householdId);
    return new Map(reminders.map((reminder) => [reminder.id, view(reminder)]));
  }

  public async apply(
    chore: ChoreEntity,
    userId: string,
    input: ChoreReminderInput | null | undefined,
  ): Promise<ChoreReminderView | null> {
    if (input === undefined) return this.sync(chore);
    if (input === null) {
      await this.remove(chore);
      return null;
    }

    this.validate(input);
    const existing = await this.find(chore);

    if (!existing) {
      this.assertFuture(input);
      const reminder = new ReminderEntity({
        id: randomUUID(),
        householdId: chore.householdId,
        createdById: userId,
        title: this.title(chore),
        remindAt: input.remindAt,
        recipientIds: [chore.assignedToId],
        notifyBeforeMinutes: input.notifyBeforeMinutes,
        isCompleted: chore.status.isDone(),
      });
      await this.reminderRepository.save(reminder);
      chore.setReminder(reminder.id);
      return view(reminder);
    }

    const rescheduled =
      existing.remindAt.getTime() !== input.remindAt.getTime() ||
      existing.notifyBeforeMinutes !== input.notifyBeforeMinutes;
    if (rescheduled) {
      this.assertFuture(input);
      existing.update({
        remindAt: input.remindAt,
        notifyBeforeMinutes: input.notifyBeforeMinutes,
      });
    }
    return this.save(chore, existing);
  }

  public async sync(chore: ChoreEntity): Promise<ChoreReminderView | null> {
    const reminder = await this.find(chore);
    return reminder ? this.save(chore, reminder) : null;
  }

  public async remove(chore: ChoreEntity): Promise<void> {
    if (chore.reminderId) {
      await this.reminderRepository.delete(chore.reminderId);
    }
    chore.setReminder(null);
  }

  private async save(
    chore: ChoreEntity,
    reminder: ReminderEntity,
  ): Promise<ChoreReminderView> {
    reminder.update({
      title: this.title(chore),
      recipientIds: [chore.assignedToId],
      isCompleted:
        chore.status.isDone() ||
        reminder.notifyAt().getTime() <= this.now().getTime(),
    });
    await this.reminderRepository.update(reminder);
    return view(reminder);
  }

  private validate(input: ChoreReminderInput): void {
    if (
      !(input.remindAt instanceof Date) ||
      Number.isNaN(input.remindAt.getTime())
    ) {
      throw new InvalidChoreException('La date du rappel est invalide.');
    }
    if (
      !(CHORE_REMINDER_OFFSETS as readonly number[]).includes(
        input.notifyBeforeMinutes,
      )
    ) {
      throw new InvalidChoreException(
        'Le rappel doit être le jour même, la veille ou 2 jours avant.',
      );
    }
  }

  private assertFuture(input: ChoreReminderInput): void {
    const notifyAt =
      input.remindAt.getTime() - input.notifyBeforeMinutes * 60_000;
    if (notifyAt <= this.now().getTime()) {
      throw new InvalidChoreException("L'heure du rappel est déjà passée.");
    }
  }

  private title(chore: ChoreEntity): string {
    return `Corvée : ${chore.name}`;
  }
}
