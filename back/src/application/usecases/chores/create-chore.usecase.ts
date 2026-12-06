import { randomUUID } from 'crypto';
import {
  ChoreEntity,
  InvalidChoreException,
} from '../../../domain/entities/chore.entity';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { ChoreStatusValue } from '../../../domain/value-objects/chore-status.value-object';
import { ChoreRepositoryInterface } from '../../repositories/chore.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ChoreEventsInterface } from '../../services/chore-events.interface';
import { requireActiveMember } from '../households/household-access';

export interface CreateChoreCommand {
  userId: string;
  householdId: string;
  assignedToId: string;
  name: string;
  description?: string;
  dueDate: Date;
  tags?: string[];
}

export interface CreateChoreResult {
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

export class CreateChoreUseCase {
  constructor(
    private readonly choreRepository: ChoreRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly choreEvents: ChoreEventsInterface,
  ) {}

  public async execute(
    command: CreateChoreCommand,
  ): Promise<CreateChoreResult> {
    const membership = await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );
    if (membership.role === 'guest') {
      throw new ForbiddenError('A guest cannot manage chores');
    }

    const assignee = await this.householdMemberRepository.findOne(
      command.householdId,
      command.assignedToId,
    );
    if (!assignee || !assignee.isActive()) {
      throw new InvalidChoreException(
        'La personne assignée doit être membre du foyer.',
      );
    }

    const chore = new ChoreEntity({
      id: randomUUID(),
      householdId: command.householdId,
      createdById: command.userId,
      assignedToId: command.assignedToId,
      name: command.name,
      description: command.description,
      dueDate: command.dueDate,
      tags: command.tags,
    });

    await this.choreRepository.save(chore);

    const result: CreateChoreResult = {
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
      type: 'created',
      householdId: chore.householdId,
      chore: result,
    });

    return result;
  }
}
