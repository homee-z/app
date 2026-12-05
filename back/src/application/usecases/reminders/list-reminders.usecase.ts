import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ReminderRepositoryInterface } from '../../repositories/reminder.repository.interface';
import { requireActiveMember } from '../households/household-access';
import { ReminderSummary, toReminderSummary } from './reminder-summary';

export interface ListRemindersCommand {
  userId: string;
  householdId: string;
}

// Tous les membres actifs (invités compris) voient les rappels du foyer.
export class ListRemindersUseCase {
  constructor(
    private readonly reminderRepository: ReminderRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
  ) {}

  public async execute(
    command: ListRemindersCommand,
  ): Promise<ReminderSummary[]> {
    await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );

    const reminders = await this.reminderRepository.findByHousehold(
      command.householdId,
    );
    return reminders.map(toReminderSummary);
  }
}
