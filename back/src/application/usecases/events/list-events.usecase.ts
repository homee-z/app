import { EventRepositoryInterface } from '../../repositories/event.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { requireActiveMember } from '../households/household-access';

export interface ListEventsCommand {
  userId: string;
  householdId: string;
}

export interface EventSummary {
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

export class ListEventsUseCase {
  constructor(
    private readonly eventRepository: EventRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
  ) {}

  public async execute(command: ListEventsCommand): Promise<EventSummary[]> {
    await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );

    const events = await this.eventRepository.findByHousehold(
      command.householdId,
    );

    return events.map((event) => ({
      id: event.id,
      householdId: event.householdId,
      createdById: event.createdById,
      assignedToId: event.assignedToId,
      name: event.name,
      description: event.description,
      startDate: event.startDate,
      endDate: event.endDate,
      createdAt: event.createdAt,
    }));
  }
}
