import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ReminderRepositoryInterface } from '../../repositories/reminder.repository.interface';
import { requireActiveMember } from '../households/household-access';
import { assertCanManage, requireReminder } from './reminder-summary';

export interface DeleteReminderCommand {
  userId: string;
  householdId: string;
  reminderId: string;
}

export class DeleteReminderUseCase {
  constructor(
    private readonly reminderRepository: ReminderRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
  ) {}

  public async execute(command: DeleteReminderCommand): Promise<void> {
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

    await this.reminderRepository.delete(reminder.id);
  }
}
