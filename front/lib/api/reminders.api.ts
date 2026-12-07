import { request } from "@/lib/api/api.client";
import { fetchWithOfflineCache } from "@/lib/offline/offline-sync";
import { Reminder, ReminderRecurrence } from "@/types/reminder-types";

const base = (householdId: string) => `/households/${householdId}/reminders`;

export const listReminders = (householdId: string) =>
  fetchWithOfflineCache<Reminder[]>(`reminders:${householdId}`, base(householdId)).then(
    (res) => res.data,
  );

export interface CreateReminderInput {
  title: string;
  remindAt: string;
  recurrence?: ReminderRecurrence;
  recipientIds?: string[];
  notifyBeforeMinutes?: number;
}

export const createReminder = (householdId: string, input: CreateReminderInput) =>
  request<Reminder>(base(householdId), {
    method: "POST",
    body: JSON.stringify(input),
  });

export interface UpdateReminderInput {
  title?: string;
  remindAt?: string;
  recurrence?: ReminderRecurrence;
  recipientIds?: string[];
  notifyBeforeMinutes?: number;
  isPaused?: boolean;
  isCompleted?: boolean;
}

export const updateReminder = (householdId: string, reminderId: string, input: UpdateReminderInput) =>
  request<Reminder>(`${base(householdId)}/${reminderId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

export const deleteReminder = (householdId: string, reminderId: string) =>
  request<null>(`${base(householdId)}/${reminderId}`, { method: "DELETE" });
