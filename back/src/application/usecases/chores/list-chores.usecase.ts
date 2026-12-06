import { ChoreRepositoryInterface } from '../../repositories/chore.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ChoreEventData } from '../../services/chore-events.interface';
import { requireActiveMember } from '../households/household-access';
import { ChoreReminders, toChoreData } from './chore-reminders';

export interface ListChoresCommand {
  userId: string;
  householdId: string;
}

export type ChoreSummary = ChoreEventData;

export class ListChoresUseCase {
  constructor(
    private readonly choreRepository: ChoreRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly choreReminders: ChoreReminders,
  ) {}

  public async execute(command: ListChoresCommand): Promise<ChoreSummary[]> {
    await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );

    const [chores, reminders] = await Promise.all([
      this.choreRepository.findByHousehold(command.householdId),
      this.choreReminders.viewsByHousehold(command.householdId),
    ]);

    return chores.map((chore) =>
      toChoreData(
        chore,
        chore.reminderId ? (reminders.get(chore.reminderId) ?? null) : null,
      ),
    );
  }
}
