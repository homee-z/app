import { InvalidChoreException } from '../../../domain/entities/chore.entity';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { ChoreRepositoryInterface } from '../../repositories/chore.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import {
  ChoreEventData,
  ChoreEventsInterface,
} from '../../services/chore-events.interface';
import { requireActiveMember } from '../households/household-access';
import { NotifyUserUsecase } from '../notifications/notify-user.usecase';
import {
  ChoreReminderInput,
  ChoreReminders,
  toChoreData,
} from './chore-reminders';

export interface UpdateChoreCommand {
  userId: string;
  householdId: string;
  choreId: string;
  name?: string;
  description?: string;
  dueDate?: Date;
  tags?: string[];
  assignedToId?: string;
  reminder?: ChoreReminderInput | null;
}

export type UpdateChoreResult = ChoreEventData;

export class UpdateChoreUseCase {
  constructor(
    private readonly choreRepository: ChoreRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly choreEvents: ChoreEventsInterface,
    private readonly choreReminders: ChoreReminders,
    private readonly notifyUser?: NotifyUserUsecase,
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

    const previousAssigneeId = chore.assignedToId;

    chore.update({
      name: command.name,
      description: command.description,
      dueDate: command.dueDate,
      tags: command.tags,
      assignedToId: command.assignedToId,
    });

    const reminder = await this.choreReminders.apply(
      chore,
      command.userId,
      command.reminder,
    );
    await this.choreRepository.update(chore);

    const result = toChoreData(chore, reminder);

    this.choreEvents.publish({
      type: 'updated',
      householdId: chore.householdId,
      chore: result,
    });

    const wasReassigned =
      command.assignedToId !== undefined &&
      command.assignedToId !== previousAssigneeId;

    if (
      this.notifyUser &&
      wasReassigned &&
      chore.assignedToId !== command.userId
    ) {
      try {
        await this.notifyUser.execute({
          userId: chore.assignedToId,
          payload: {
            title: 'Corvée réassignée',
            body: `La corvée "${chore.name}" t'a été assignée.`,
          },
        });
      } catch (error) {
        console.warn(
          `Failed to notify new assignee for chore ${chore.id}:`,
          error instanceof Error ? error.message : error,
        );
      }
    }

    return result;
  }
}
