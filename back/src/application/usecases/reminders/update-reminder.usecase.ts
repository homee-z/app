import {
  InvalidReminderException,
  ReminderRecurrence,
} from '../../../domain/entities/reminder.entity';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ReminderRepositoryInterface } from '../../repositories/reminder.repository.interface';
import { requireActiveMember } from '../households/household-access';
import {
  ReminderSummary,
  assertCanManage,
  assertRecipientsAreMembers,
  requireReminder,
  toReminderSummary,
} from './reminder-summary';

export interface UpdateReminderCommand {
  userId: string;
  householdId: string;
  reminderId: string;
  title?: string;
  remindAt?: Date;
  recurrence?: ReminderRecurrence;
  recipientIds?: string[];
  isCompleted?: boolean;
}

export class UpdateReminderUseCase {
  constructor(
    private readonly reminderRepository: ReminderRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly now: () => Date = () => new Date(),
  ) {}

  public async execute(
    command: UpdateReminderCommand,
  ): Promise<ReminderSummary> {
    const membership = await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );
    const reminder = await requireReminder(
      this.reminderRepository,
      command.householdId,
      command.reminderId,
    );
    assertCanManage(membership, reminder);

    if (
      command.remindAt !== undefined &&
      command.remindAt.getTime() <= this.now().getTime()
    ) {
      throw new InvalidReminderException(
        'La date du rappel doit être dans le futur.',
      );
    }
    if (command.recipientIds !== undefined) {
      await assertRecipientsAreMembers(
        this.householdMemberRepository,
        command.householdId,
        command.recipientIds,
      );
    }

    reminder.update({
      title: command.title,
      remindAt: command.remindAt,
      recurrence: command.recurrence,
      recipientIds: command.recipientIds,
      isCompleted: command.isCompleted,
    });

    await this.reminderRepository.update(reminder);
    return toReminderSummary(reminder);
  }
}
