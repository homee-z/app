import { randomUUID } from 'crypto';
import {
  ChoreEntity,
  InvalidChoreException,
} from '../../../domain/entities/chore.entity';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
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

export interface CreateChoreCommand {
  userId: string;
  householdId: string;
  assignedToId: string;
  name: string;
  description?: string;
  dueDate: Date;
  tags?: string[];
  reminder?: ChoreReminderInput | null;
}

export type CreateChoreResult = ChoreEventData;

export class CreateChoreUseCase {
  constructor(
    private readonly choreRepository: ChoreRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly choreEvents: ChoreEventsInterface,
    private readonly choreReminders: ChoreReminders,
    private readonly notifyUser?: NotifyUserUsecase,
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

    const reminder = await this.choreReminders.apply(
      chore,
      command.userId,
      command.reminder,
    );
    await this.choreRepository.save(chore);

    const result = toChoreData(chore, reminder);

    this.choreEvents.publish({
      type: 'created',
      householdId: chore.householdId,
      chore: result,
    });

    if (this.notifyUser && chore.assignedToId !== command.userId) {
      try {
        await this.notifyUser.execute({
          userId: chore.assignedToId,
          payload: {
            title: 'Nouvelle corvée',
            body: `La corvée "${chore.name}" t'a été assignée.`,
          },
        });
      } catch (error) {
        console.warn(
          `Failed to notify assignee for chore ${chore.id}:`,
          error instanceof Error ? error.message : error,
        );
      }
    }

    return result;
  }
}
