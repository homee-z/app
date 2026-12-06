export type ReminderRecurrence = "none" | "daily" | "weekly" | "monthly" | "yearly";

export interface Reminder {
  id: string;
  householdId: string;
  createdById: string;
  title: string;
  remindAt: string;
  recurrence: ReminderRecurrence;
  recipientIds: string[];
  // Les destinataires sont prévenus à remindAt - notifyBeforeMinutes.
  notifyBeforeMinutes: number;
  isPaused: boolean;
  isCompleted: boolean;
  lastSentAt: string | null;
  createdAt: string;
}
