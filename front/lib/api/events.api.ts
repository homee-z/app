import { request } from "@/lib/api/api.client";
import type { CalendarEvent, CreateEventInput, UpdateEventInput } from "@/types/event-types";

const base = (householdId: string) => `/households/${householdId}/events`;

export const eventsStreamPath = (householdId: string) => `${base(householdId)}/stream`;

export const listEvents = (householdId: string) => request<CalendarEvent[]>(base(householdId));

export const createEvent = (householdId: string, input: CreateEventInput) =>
    request<CalendarEvent>(base(householdId), {
        method: "POST",
        body: JSON.stringify(input),
    });

export const updateEvent = (householdId: string, eventId: string, input: UpdateEventInput) =>
    request<CalendarEvent>(`${base(householdId)}/${eventId}`, {
        method: "PATCH",
        body: JSON.stringify(input),
    });

export const deleteEvent = (householdId: string, eventId: string) => request<null>(`${base(householdId)}/${eventId}`, { method: "DELETE" });
