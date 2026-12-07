export interface CalendarEvent {
    id: string;
    householdId: string;
    createdById: string;
    assignedToId: string;
    name: string;
    description: string;
    startDate: string;
    endDate: string;
    createdAt: string;
}

export interface CreateEventInput {
    name: string;
    description?: string;
    startDate: string;
    endDate: string;
    assignedToId: string;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export type EventChange =
    | { type: "created"; householdId: string; event: CalendarEvent }
    | { type: "updated"; householdId: string; event: CalendarEvent }
    | { type: "deleted"; householdId: string; eventId: string };
