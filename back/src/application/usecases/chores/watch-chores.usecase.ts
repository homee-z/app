import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import {
  ChoreEventListener,
  ChoreEventsInterface,
} from '../../services/chore-events.interface';
import { requireActiveMember } from '../households/household-access';

export interface WatchChoresCommand {
  userId: string;
  householdId: string;
  onEvent: ChoreEventListener;
}

export class WatchChoresUseCase {
  constructor(
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly choreEvents: ChoreEventsInterface,
  ) {}

  public async execute(command: WatchChoresCommand): Promise<() => void> {
    await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );

    return this.choreEvents.subscribe(command.householdId, command.onEvent);
  }
}
