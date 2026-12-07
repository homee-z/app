import { InvalidEventException } from '../../../domain/entities/event.entity';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { EventRepositoryInterface } from '../../repositories/event.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { EventChangesInterface } from '../../services/event-changes.interface';
import { requireActiveMember } from '../households/household-access';

export interface UpdateEventCommand {
  userId: string;
  householdId: string;
  eventId: string;
  name?: string;
  description?: string;
  startDate?: Date;
  endDate?: Date;
  assignedToId?: string;
}

export interface UpdateEventResult {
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

export class UpdateEventUseCase {
  constructor(
    private readonly eventRepository: EventRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly eventChanges: EventChangesInterface,
  ) {}

  public async execute(
    command: UpdateEventCommand,
  ): Promise<UpdateEventResult> {
    const membership = await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );
    if (membership.role === 'guest') {
      throw new ForbiddenError('A guest cannot manage events');
    }

    const event = await this.eventRepository.findById(command.eventId);
    if (!event || event.householdId !== command.householdId) {
      throw new NotFoundError('Event not found');
    }

    if (command.assignedToId !== undefined) {
      const assignee = await this.householdMemberRepository.findOne(
        command.householdId,
        command.assignedToId,
      );
      if (!assignee || !assignee.isActive()) {
        throw new InvalidEventException(
          'La personne assignée doit être membre du foyer.',
        );
      }
    }

    event.update({
      name: command.name,
      description: command.description,
      startDate: command.startDate,
      endDate: command.endDate,
      assignedToId: command.assignedToId,
    });

    await this.eventRepository.update(event);

    const result: UpdateEventResult = {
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
      type: 'updated',
      householdId: event.householdId,
      event: result,
    });

    return result;
  }
}
