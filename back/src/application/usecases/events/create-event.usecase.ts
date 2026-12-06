import { randomUUID } from 'crypto';
import {
  EventEntity,
  InvalidEventException,
} from '../../../domain/entities/event.entity';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { EventRepositoryInterface } from '../../repositories/event.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { EventChangesInterface } from '../../services/event-changes.interface';
import { requireActiveMember } from '../households/household-access';

export interface CreateEventCommand {
  userId: string;
  householdId: string;
  assignedToId: string;
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
}

export interface CreateEventResult {
  id: string;
  householdId: string;
  createdById: string;
  assignedToId: string;
  name: string;
  description: string;
  startDate: Date;
  endDate: Date;
  createdAt: Date;
}

export class CreateEventUseCase {
  constructor(
    private readonly eventRepository: EventRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly eventChanges: EventChangesInterface,
  ) {}

  public async execute(
    command: CreateEventCommand,
  ): Promise<CreateEventResult> {
    const membership = await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );
    if (membership.role === 'guest') {
      throw new ForbiddenError('A guest cannot manage events');
    }

    const assignee = await this.householdMemberRepository.findOne(
      command.householdId,
      command.assignedToId,
    );
    if (!assignee || !assignee.isActive()) {
      throw new InvalidEventException(
        'La personne assignée doit être membre du foyer.',
      );
    }

    const event = new EventEntity({
      id: randomUUID(),
      householdId: command.householdId,
      createdById: command.userId,
      assignedToId: command.assignedToId,
      name: command.name,
      description: command.description,
      startDate: command.startDate,
      endDate: command.endDate,
    });

    await this.eventRepository.save(event);

    const result: CreateEventResult = {
      id: event.id,
      householdId: event.householdId,
      createdById: event.createdById,
      assignedToId: event.assignedToId,
      name: event.name,
      description: event.description,
      startDate: event.startDate,
      endDate: event.endDate,
      createdAt: event.createdAt,
    };

    this.eventChanges.publish({
      type: 'created',
      householdId: event.householdId,
      event: result,
    });

    return result;
  }
}
