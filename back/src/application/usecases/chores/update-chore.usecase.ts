import { InvalidChoreException } from '../../../domain/entities/chore.entity';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { ChoreStatusValue } from '../../../domain/value-objects/chore-status.value-object';
import { ChoreRepositoryInterface } from '../../repositories/chore.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ChoreEventsInterface } from '../../services/chore-events.interface';
import { requireActiveMember } from '../households/household-access';

export interface UpdateChoreCommand {
  userId: string;
  householdId: string;
  choreId: string;
  name?: string;
  description?: string;
  dueDate?: Date;
  tags?: string[];
  assignedToId?: string;
}

export interface UpdateChoreResult {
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

export class UpdateChoreUseCase {
  constructor(
    private readonly choreRepository: ChoreRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly choreEvents: ChoreEventsInterface,
  ) {}

  public async execute(
    command: UpdateChoreCommand,
  ): Promise<UpdateChoreResult> {
    const membership = await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );
    if (membership.role === 'guest') {
      throw new ForbiddenError('A guest cannot manage chores');
    }

    const chore = await this.choreRepository.findById(command.choreId);
    if (!chore || chore.householdId !== command.householdId) {
      throw new NotFoundError('Chore not found');
    }

    if (command.assignedToId !== undefined) {
      const assignee = await this.householdMemberRepository.findOne(
        command.householdId,
        command.assignedToId,
      );
      if (!assignee || !assignee.isActive()) {
        throw new InvalidChoreException(
          'La personne assignée doit être membre du foyer.',
        );
      }
    }

    chore.update({
      name: command.name,
      description: command.description,
      dueDate: command.dueDate,
      tags: command.tags,
      assignedToId: command.assignedToId,
    });

    await this.choreRepository.update(chore);

    const result: UpdateChoreResult = {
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
