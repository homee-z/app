import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { ChoreRepositoryInterface } from '../../repositories/chore.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ChoreEventsInterface } from '../../services/chore-events.interface';
import { requireActiveMember } from '../households/household-access';
import { ChoreReminders } from './chore-reminders';

export interface DeleteChoreCommand {
  userId: string;
  householdId: string;
  choreId: string;
}

export class DeleteChoreUseCase {
  constructor(
    private readonly choreRepository: ChoreRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly choreEvents: ChoreEventsInterface,
    private readonly choreReminders: ChoreReminders,
  ) {}

  public async execute(command: DeleteChoreCommand): Promise<void> {
    const membership = await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );

    const chore = await this.choreRepository.findById(command.choreId);
    if (!chore || chore.householdId !== command.householdId) {
      throw new NotFoundError('Chore not found');
    }

    if (chore.createdById !== command.userId && !membership.isAdmin()) {
      throw new ForbiddenError(
        'Only the author of the chore or an admin can delete it',
      );
    }

    await this.choreRepository.delete(chore.id);
    await this.choreReminders.remove(chore);

    this.choreEvents.publish({
      type: 'deleted',
      householdId: chore.householdId,
      choreId: chore.id,
    });
  }
}
