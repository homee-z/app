import { DomainError } from '../errors/domain.error';

export const REMINDER_TITLE_MAX = 200;
export const REMINDER_RECIPIENTS_MAX = 50;

export const REMINDER_RECURRENCES = [
  'none',
  'daily',
  'weekly',
  'monthly',
] as const;
export type ReminderRecurrence = (typeof REMINDER_RECURRENCES)[number];

export class InvalidReminderException extends DomainError {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidReminderException';
  }
}

export interface ReminderProps {
  id: string;
  householdId: string;
  createdById: string;
  title: string;
  remindAt: Date;
  recurrence?: ReminderRecurrence;
  recipientIds: string[];
  isCompleted?: boolean;
  lastSentAt?: Date | null;
  createdAt?: Date;
}

export interface UpdateReminderParams {
  title?: string;
  remindAt?: Date;
  recurrence?: ReminderRecurrence;
  recipientIds?: string[];
  isCompleted?: boolean;
}

// Calculs en UTC : un rappel quotidien à 8 h (Paris) passe à 9 h au changement d'heure de mars.
export function nextOccurrence(
  date: Date,
  recurrence: Exclude<ReminderRecurrence, 'none'>,
): Date {
  const next = new Date(date);
  if (recurrence === 'daily') {
    next.setUTCDate(next.getUTCDate() + 1);
  } else if (recurrence === 'weekly') {
    next.setUTCDate(next.getUTCDate() + 7);
  } else {
    // Le 31 janvier devient le 28 (ou 29) février, pas le 3 mars.
    const day = next.getUTCDate();
    next.setUTCDate(1);
    next.setUTCMonth(next.getUTCMonth() + 1);
    const lastDay = new Date(
      Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0),
    ).getUTCDate();
    next.setUTCDate(Math.min(day, lastDay));
  }
  return next;
}

export class ReminderEntity {
  public readonly id: string;
  public readonly householdId: string;
  public readonly createdById: string;
  public title: string;
  public remindAt: Date;
  public recurrence: ReminderRecurrence;
  public recipientIds: string[];
  public isCompleted: boolean;
  public lastSentAt: Date | null;
  public readonly createdAt: Date;

  constructor(props: ReminderProps) {
    this.validateTitle(props.title);
    this.validateRemindAt(props.remindAt);
    const recurrence = props.recurrence ?? 'none';
    this.validateRecurrence(recurrence);

    this.id = props.id;
    this.householdId = props.householdId;
    this.createdById = props.createdById;
    this.title = props.title.trim();
    this.remindAt = props.remindAt;
    this.recurrence = recurrence;
    this.recipientIds = this.normalizeRecipients(props.recipientIds);
    this.isCompleted = props.isCompleted ?? false;
    this.lastSentAt = props.lastSentAt ?? null;
    this.createdAt = props.createdAt ?? new Date();
  }

  update(params: UpdateReminderParams): void {
    if (params.title !== undefined) {
      this.validateTitle(params.title);
      this.title = params.title.trim();
    }
    if (params.recurrence !== undefined) {
      this.validateRecurrence(params.recurrence);
      this.recurrence = params.recurrence;
    }
    if (params.recipientIds !== undefined) {
      this.recipientIds = this.normalizeRecipients(params.recipientIds);
    }
    if (params.remindAt !== undefined) {
      this.validateRemindAt(params.remindAt);
      this.remindAt = params.remindAt;
      // Reprogrammer un rappel le réactive.
      this.isCompleted = false;
    }
    if (params.isCompleted !== undefined) {
      this.isCompleted = params.isCompleted;
    }
  }

  isDue(now: Date): boolean {
    return !this.isCompleted && this.remindAt.getTime() <= now.getTime();
  }

  // Après l'envoi : un rappel unique est terminé, un rappel récurrent passe à la prochaine échéance future
  // (si le serveur était arrêté, les échéances manquées ne sont pas envoyées en rafale).
  markSent(now: Date): void {
    this.lastSentAt = now;
    if (this.recurrence === 'none') {
      this.isCompleted = true;
      return;
    }
    let next = nextOccurrence(this.remindAt, this.recurrence);
    while (next.getTime() <= now.getTime()) {
      next = nextOccurrence(next, this.recurrence);
    }
    this.remindAt = next;
  }

  private validateTitle(title: string): void {
    const trimmed = title.trim();
    if (trimmed.length < 1 || trimmed.length > REMINDER_TITLE_MAX) {
      throw new InvalidReminderException(
        `Le titre doit contenir entre 1 et ${REMINDER_TITLE_MAX} caractères.`,
      );
    }
  }

  private validateRemindAt(remindAt: Date): void {
    if (!(remindAt instanceof Date) || Number.isNaN(remindAt.getTime())) {
      throw new InvalidReminderException('La date du rappel est invalide.');
    }
  }

  private validateRecurrence(recurrence: string): void {
    if (!(REMINDER_RECURRENCES as readonly string[]).includes(recurrence)) {
      throw new InvalidReminderException('La répétition est invalide.');
    }
  }

  private normalizeRecipients(recipientIds: string[]): string[] {
    const unique = [...new Set(recipientIds)];
    if (unique.length === 0) {
      throw new InvalidReminderException(
        'Un rappel doit avoir au moins un destinataire.',
      );
    }
    if (unique.length > REMINDER_RECIPIENTS_MAX) {
      throw new InvalidReminderException(
        `Un rappel ne peut pas avoir plus de ${REMINDER_RECIPIENTS_MAX} destinataires.`,
      );
    }
    return unique;
  }
}
