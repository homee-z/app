import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import {
  ChoreStatus,
  ChoreStatusValue,
} from '../../../domain/value-objects/chore-status.value-object';
import { ChoreRepositoryInterface } from '../../repositories/chore.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ChoreEventsInterface } from '../../services/chore-events.interface';
import { requireActiveMember } from '../households/household-access';

export interface UpdateChoreStatusCommand {
  userId: string;
  householdId: string;
  choreId: string;
  status: string;
}

export interface UpdateChoreStatusResult {
  id: string;
  householdId: string;
  createdById: string;
  assignedToId: string;
  name: string;
  description: string;
  status: ChoreStatusValue;
  dueDate: Date;
  tags: string[];
  createdAt: Date;
}

export class UpdateChoreStatusUseCase {
  constructor(
    private readonly choreRepository: ChoreRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly choreEvents: ChoreEventsInterface,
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

    await this.choreRepository.update(chore);

    const result: UpdateChoreStatusResult = {
      id: chore.id,
      householdId: chore.householdId,
      createdById: chore.createdById,
      assignedToId: chore.assignedToId,
      name: chore.name,
      description: chore.description,
      status: chore.status.value,
      dueDate: chore.dueDate,
      tags: [...chore.tags],
      createdAt: chore.createdAt,
    };

    this.choreEvents.publish({
      type: 'updated',
      householdId: chore.householdId,
      chore: result,
    });

    return result;
  }
}
