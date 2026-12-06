import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import {
  EventChangeListener,
  EventChangesInterface,
} from '../../services/event-changes.interface';
import { requireActiveMember } from '../households/household-access';

export interface WatchEventsCommand {
  userId: string;
  householdId: string;
  onChange: EventChangeListener;
}

export class WatchEventsUseCase {
  constructor(
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly eventChanges: EventChangesInterface,
  ) {}

  public async execute(command: WatchEventsCommand): Promise<() => void> {
    await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );

    return this.eventChanges.subscribe(command.householdId, command.onChange);
  }
}
