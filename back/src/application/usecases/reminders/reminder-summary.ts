import {
  InvalidReminderException,
  ReminderEntity,
  ReminderRecurrence,
} from '../../../domain/entities/reminder.entity';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { HouseholdMember } from '../../../domain/entities/household-member.entity';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ReminderRepositoryInterface } from '../../repositories/reminder.repository.interface';

export interface ReminderSummary {
  id: string;
  householdId: string;
  createdById: string;
  title: string;
  remindAt: Date;
  recurrence: ReminderRecurrence;
  recipientIds: string[];
  notifyBeforeMinutes: number;
  isPaused: boolean;
  isCompleted: boolean;
  lastSentAt: Date | null;
  createdAt: Date;
}

export function toReminderSummary(reminder: ReminderEntity): ReminderSummary {
  return {
    id: reminder.id,
    householdId: reminder.householdId,
    createdById: reminder.createdById,
    title: reminder.title,
    remindAt: reminder.remindAt,
    recurrence: reminder.recurrence,
    recipientIds: [...reminder.recipientIds],
    notifyBeforeMinutes: reminder.notifyBeforeMinutes,
    isPaused: reminder.isPaused,
    isCompleted: reminder.isCompleted,
    lastSentAt: reminder.lastSentAt,
    createdAt: reminder.createdAt,
  };
}

// Les invités ont un accès en lecture seule au foyer.
export function assertCanWrite(membership: HouseholdMember): void {
  if (membership.role === 'guest') {
    throw new ForbiddenError('Un invité ne peut pas gérer les rappels');
  }
}

// Seuls le créateur du rappel et les admins du foyer peuvent le modifier ou le supprimer.
export function assertCanManage(
  membership: HouseholdMember,
  reminder: ReminderEntity,
): void {
  assertCanWrite(membership);
  if (reminder.createdById !== membership.userId && !membership.isAdmin()) {
    throw new ForbiddenError(
      "Seuls l'auteur du rappel et les admins peuvent le modifier",
    );
  }
}

export async function requireReminder(
  reminders: ReminderRepositoryInterface,
  householdId: string,
  reminderId: string,
): Promise<ReminderEntity> {
  const reminder = await reminders.findById(reminderId);
  if (!reminder || reminder.householdId !== householdId) {
    throw new NotFoundError('Reminder not found');
  }
  return reminder;
}

// Chaque destinataire doit être un membre actif du foyer.
export async function assertRecipientsAreMembers(
  members: HouseholdMemberRepositoryInterface,
  householdId: string,
  recipientIds: string[],
): Promise<void> {
  const active = new Set(
    (await members.findByHousehold(householdId))
      .filter((m) => m.isActive())
      .map((m) => m.userId),
  );
  if (recipientIds.some((id) => !active.has(id))) {
    throw new InvalidReminderException(
      'Chaque destinataire doit être un membre du foyer.',
    );
  }
}
