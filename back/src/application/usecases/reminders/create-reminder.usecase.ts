import { randomUUID } from 'crypto';
import {
  InvalidReminderException,
  ReminderEntity,
  ReminderRecurrence,
} from '../../../domain/entities/reminder.entity';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ReminderRepositoryInterface } from '../../repositories/reminder.repository.interface';
import { requireActiveMember } from '../households/household-access';
import {
  ReminderSummary,
  assertCanWrite,
  assertRecipientsAreMembers,
  toReminderSummary,
} from './reminder-summary';

export interface CreateReminderCommand {
  userId: string;
  householdId: string;
  title: string;
  remindAt: Date;
  recurrence?: ReminderRecurrence;
  notifyBeforeMinutes?: number;
  // Absent ou vide : le rappel est pour son créateur.
  recipientIds?: string[];
}

export class CreateReminderUseCase {
  constructor(
    private readonly reminderRepository: ReminderRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly now: () => Date = () => new Date(),
  ) {}

  public async execute(
    command: CreateReminderCommand,
  ): Promise<ReminderSummary> {
    const membership = await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );
    assertCanWrite(membership);

    if (command.remindAt.getTime() <= this.now().getTime()) {
      throw new InvalidReminderException(
        'Choisissez une date qui n’est pas encore passée.',
      );
    }

    const recipientIds = command.recipientIds?.length
      ? command.recipientIds
      : [command.userId];
    await assertRecipientsAreMembers(
      this.householdMemberRepository,
      command.householdId,
      recipientIds,
    );

    const reminder = new ReminderEntity({
      id: randomUUID(),
      householdId: command.householdId,
      createdById: command.userId,
      title: command.title,
      remindAt: command.remindAt,
      recurrence: command.recurrence,
      notifyBeforeMinutes: command.notifyBeforeMinutes,
      recipientIds,
    });

    await this.reminderRepository.save(reminder);
    return toReminderSummary(reminder);
  }
}
