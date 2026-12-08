import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ReminderRepositoryInterface } from '../../repositories/reminder.repository.interface';
import { requireActiveMember } from '../households/household-access';
import {
  ReminderSummary,
  assertNotGuest,
  toReminderSummary,
} from './reminder-summary';

export interface ListRemindersCommand {
  userId: string;
  householdId: string;
}

// Les membres actifs voient les rappels du foyer. Les invités n'y ont pas accès.
export class ListRemindersUseCase {
  constructor(
    private readonly reminderRepository: ReminderRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
  ) {}

  public async execute(
    command: ListRemindersCommand,
  ): Promise<ReminderSummary[]> {
    const membership = await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );
    assertNotGuest(membership);

    const reminders = await this.reminderRepository.findByHousehold(
      command.householdId,
    );
    return reminders.map(toReminderSummary);
  }
}
