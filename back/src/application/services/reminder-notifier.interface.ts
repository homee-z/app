export const REMINDER_NOTIFIER = Symbol('REMINDER_NOTIFIER');

export interface ReminderNotification {
  reminderId: string;
  householdId: string;
  title: string;
  recipientIds: string[];
}

// Canal d'envoi des rappels (push, mail...). Une erreur d'envoi ne bloque pas les autres rappels.
export interface ReminderNotifierInterface {
  notify(notification: ReminderNotification): Promise<void>;
}
