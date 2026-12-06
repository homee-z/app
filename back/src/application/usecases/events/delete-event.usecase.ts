import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { EventRepositoryInterface } from '../../repositories/event.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { EventChangesInterface } from '../../services/event-changes.interface';
import { requireActiveMember } from '../households/household-access';

export interface DeleteEventCommand {
  userId: string;
  householdId: string;
  eventId: string;
}

export class DeleteEventUseCase {
  constructor(
    private readonly eventRepository: EventRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly eventChanges: EventChangesInterface,
  ) {}

  public async execute(command: DeleteEventCommand): Promise<void> {
    const membership = await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );

    const event = await this.eventRepository.findById(command.eventId);
    if (!event || event.householdId !== command.householdId) {
      throw new NotFoundError('Event not found');
    }

    if (event.createdById !== command.userId && !membership.isAdmin()) {
      throw new ForbiddenError(
        'Only the author of the event or an admin can delete it',
      );
    }

    await this.eventRepository.delete(event.id);

    this.eventChanges.publish({
      type: 'deleted',
      householdId: event.householdId,
      eventId: event.id,
    });
  }
}
