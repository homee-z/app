import { DomainError } from '../errors/domain.error';

export const REMINDER_TITLE_MAX = 200;
export const REMINDER_RECIPIENTS_MAX = 50;
// « Prévenir … avant » : jusqu'à 4 semaines avant l'échéance.
export const REMINDER_NOTIFY_BEFORE_MAX = 4 * 7 * 24 * 60;

export const REMINDER_RECURRENCES = [
  'none',
  'daily',
  'weekly',
  'monthly',
  'yearly',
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
  notifyBeforeMinutes?: number;
  isPaused?: boolean;
  isCompleted?: boolean;
  lastSentAt?: Date | null;
  createdAt?: Date;
}

export interface UpdateReminderParams {
  title?: string;
  remindAt?: Date;
  recurrence?: ReminderRecurrence;
  recipientIds?: string[];
  notifyBeforeMinutes?: number;
  isPaused?: boolean;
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
    return next;
  }
  if (recurrence === 'weekly') {
    next.setUTCDate(next.getUTCDate() + 7);
    return next;
  }
  return addMonths(next, recurrence === 'monthly' ? 1 : 12);
}

// Le 31 janvier devient le 28 (ou 29) février, pas le 3 mars ; le 29 février devient le 28 l'année suivante.
function addMonths(date: Date, months: number): Date {
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date;
}

export class ReminderEntity {
  public readonly id: string;
  public readonly householdId: string;
  public readonly createdById: string;
  public title: string;
  public remindAt: Date;
  public recurrence: ReminderRecurrence;
  public recipientIds: string[];
  public notifyBeforeMinutes: number;
  public isPaused: boolean;
  public isCompleted: boolean;
  public lastSentAt: Date | null;
  public readonly createdAt: Date;

  constructor(props: ReminderProps) {
    this.validateTitle(props.title);
    this.validateRemindAt(props.remindAt);
    const recurrence = props.recurrence ?? 'none';
    this.validateRecurrence(recurrence);
    const notifyBefore = props.notifyBeforeMinutes ?? 0;
    this.validateNotifyBefore(notifyBefore);

    this.id = props.id;
    this.householdId = props.householdId;
    this.createdById = props.createdById;
    this.title = props.title.trim();
    this.remindAt = props.remindAt;
    this.recurrence = recurrence;
    this.recipientIds = this.normalizeRecipients(props.recipientIds);
    this.notifyBeforeMinutes = notifyBefore;
    this.isPaused = props.isPaused ?? false;
    this.isCompleted = props.isCompleted ?? false;
    this.lastSentAt = props.lastSentAt ?? null;
    this.createdAt = props.createdAt ?? new Date();
  }

  update(params: UpdateReminderParams, now: Date = new Date()): void {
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
    if (params.notifyBeforeMinutes !== undefined) {
      this.validateNotifyBefore(params.notifyBeforeMinutes);
      this.notifyBeforeMinutes = params.notifyBeforeMinutes;
    }
    if (params.isCompleted !== undefined) {
      this.isCompleted = params.isCompleted;
    }
    if (params.isPaused !== undefined) {
      const resumed = this.isPaused && !params.isPaused;
      this.isPaused = params.isPaused;
      // Un rappel récurrent remis en route ne rattrape pas les échéances passées pendant la pause.
      if (resumed && params.remindAt === undefined) this.skipMissed(now);
    }
  }

  // Moment où les destinataires sont prévenus : l'échéance moins le délai « Prévenir … avant ».
  notifyAt(): Date {
    return new Date(
      this.remindAt.getTime() - this.notifyBeforeMinutes * 60_000,
    );
  }

  isDue(now: Date): boolean {
    return (
      !this.isCompleted &&
      !this.isPaused &&
      this.notifyAt().getTime() <= now.getTime()
    );
  }

  // Après l'envoi : un rappel unique est terminé, un rappel récurrent passe à la prochaine échéance future
  // (si le serveur était arrêté, les échéances manquées ne sont pas envoyées en rafale).
  markSent(now: Date): void {
    this.lastSentAt = now;
    if (this.recurrence === 'none') {
      this.isCompleted = true;
      return;
    }
    this.remindAt = nextOccurrence(this.remindAt, this.recurrence);
    this.skipMissed(now);
  }

  private skipMissed(now: Date): void {
    if (this.recurrence === 'none') return;
    while (this.notifyAt().getTime() <= now.getTime()) {
      this.remindAt = nextOccurrence(this.remindAt, this.recurrence);
    }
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

  private validateNotifyBefore(minutes: number): void {
    if (
      !Number.isInteger(minutes) ||
      minutes < 0 ||
      minutes > REMINDER_NOTIFY_BEFORE_MAX
    ) {
      throw new InvalidReminderException(
        'Le délai de prévenance doit être compris entre 0 et 4 semaines.',
      );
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
