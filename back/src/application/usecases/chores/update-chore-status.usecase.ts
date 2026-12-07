import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { ChoreStatus } from '../../../domain/value-objects/chore-status.value-object';
import { ChoreRepositoryInterface } from '../../repositories/chore.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import {
  ChoreEventData,
  ChoreEventsInterface,
} from '../../services/chore-events.interface';
import { requireActiveMember } from '../households/household-access';
import { ChoreReminders, toChoreData } from './chore-reminders';

export interface UpdateChoreStatusCommand {
  userId: string;
  householdId: string;
  choreId: string;
  status: string;
}

export type UpdateChoreStatusResult = ChoreEventData;

export class UpdateChoreStatusUseCase {
  constructor(
    private readonly choreRepository: ChoreRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly choreEvents: ChoreEventsInterface,
    private readonly choreReminders: ChoreReminders,
  ) {}

  public async execute(
    command: UpdateChoreStatusCommand,
  ): Promise<UpdateChoreStatusResult> {
    const membership = await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );

    const chore = await this.choreRepository.findById(command.choreId);
    if (!chore || chore.householdId !== command.householdId) {
      throw new NotFoundError('Chore not found');
    }

    if (!chore.canChangeStatus(command.userId, membership.isAdmin())) {
      throw new ForbiddenError(
        'Only the assigned member or an admin can change the status',
      );
    }

    chore.changeStatus(new ChoreStatus(command.status));

    const reminder = await this.choreReminders.sync(chore);
    await this.choreRepository.update(chore);

    const result = toChoreData(chore, reminder);

    this.choreEvents.publish({
      type: 'updated',
      householdId: chore.householdId,
      chore: result,
    });

    return result;
  }
}
