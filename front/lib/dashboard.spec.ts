import { describe, expect, it } from "@jest/globals";
import {
    agendaHorizon,
    applyEventChange,
    filterAgenda,
    isHouseholdEmpty,
    itemsOn,
    monthDays,
    myTasksToday,
    nextReminderDate,
    NO_AGENDA_FILTERS,
    periodTitle,
    quickReminderDate,
    reminderOccurrences,
    shiftAnchor,
    toAgendaItems,
    upcomingReminders,
    weekDays,
} from "./dashboard";
import type { Chore } from "@/types/chore-types";
import type { CalendarEvent } from "@/types/event-types";
import type { Reminder } from "@/types/reminder-types";

const chore = (overrides: Partial<Chore> = {}): Chore => ({
    id: "c1",
    householdId: "h1",
    createdById: "alice",
    assignedToId: "bob",
    name: "Sortir les poubelles",
    description: "",
    status: "todo",
    dueDate: new Date(2026, 9, 3, 12).toISOString(),
    tags: [],
    reminder: null,
    createdAt: new Date(2026, 9, 1).toISOString(),
    ...overrides,
});

const event = (overrides: Partial<CalendarEvent> = {}): CalendarEvent => ({
    id: "e1",
    householdId: "h1",
    createdById: "alice",
    assignedToId: "alice",
    name: "RDV pédiatre",
    description: "",
    startDate: new Date(2026, 9, 3, 9, 30).toISOString(),
    endDate: new Date(2026, 9, 3, 10, 30).toISOString(),
    createdAt: new Date(2026, 9, 1).toISOString(),
    ...overrides,
});

const reminder = (overrides: Partial<Reminder> = {}): Reminder => ({
    id: "r1",
    householdId: "h1",
    createdById: "alice",
    title: "Appeler Mamie",
    remindAt: new Date(2026, 9, 3, 17).toISOString(),
    recurrence: "none",
    recipientIds: ["bob"],
    notifyBeforeMinutes: 0,
    isPaused: false,
    isCompleted: false,
    lastSentAt: null,
    createdAt: new Date(2026, 9, 1).toISOString(),
    ...overrides,
});

const DAY = new Date(2026, 9, 3, 8);

describe("toAgendaItems / itemsOn", () => {
    it("orders the day: timed items by hour, then chores without time", () => {
        const items = toAgendaItems([chore()], [event()], [reminder()]);

        expect(itemsOn(items, DAY).map((item) => item.title)).toEqual(["RDV pédiatre", "Appeler Mamie", "Sortir les poubelles"]);
    });

    it("shows a multi-day event on every day it covers and hides paused reminders", () => {
        const items = toAgendaItems([], [event({ endDate: new Date(2026, 9, 5, 18).toISOString() })], [reminder({ isPaused: true })]);

        expect(itemsOn(items, new Date(2026, 9, 4))).toHaveLength(1);
        expect(itemsOn(items, new Date(2026, 9, 6))).toHaveLength(0);
        expect(items).toHaveLength(1);
    });
});

describe("filterAgenda", () => {
    const items = toAgendaItems([chore()], [event()], [reminder({ recipientIds: ["alice", "carol"] })]);

    it("keeps everything without filters", () => {
        expect(filterAgenda(items, NO_AGENDA_FILTERS)).toHaveLength(3);
    });

    it("filters by type and by members", () => {
        expect(filterAgenda(items, { kind: "event", memberIds: [] }).map((i) => i.kind)).toEqual(["event"]);
        expect(filterAgenda(items, { kind: null, memberIds: ["carol"] }).map((i) => i.kind)).toEqual(["reminder"]);
        expect(filterAgenda(items, { kind: "chore", memberIds: ["alice"] })).toHaveLength(0);
    });
});

describe("calendar grids", () => {
    it("builds full weeks from monday", () => {
        const days = monthDays(new Date(2026, 9, 15));

        expect(days).toHaveLength(35);
        expect(days[0].getDate()).toBe(28);
        expect(days[0].getDay()).toBe(1);
        expect(weekDays(DAY).map((d) => d.getDate())).toEqual([28, 29, 30, 1, 2, 3, 4]);
    });

    it("moves by day, week or month and titles the period", () => {
        expect(shiftAnchor("week", DAY, 1).getDate()).toBe(10);
        expect(shiftAnchor("month", DAY, -1).getMonth()).toBe(8);
        expect(periodTitle("month", DAY)).toBe("Octobre 2026");
        expect(periodTitle("week", DAY)).toBe("28 sept. – 4 oct.");
        expect(periodTitle("day", DAY)).toBe("Samedi 3 octobre");
    });
});

describe("today helpers", () => {
    it("counts my open chores and reminders of the day", () => {
        const items = toAgendaItems(
            [chore(), chore({ id: "c2", status: "done" }), chore({ id: "c3", assignedToId: "alice" })],
            [event({ assignedToId: "bob" })],
            [reminder()],
        );

        expect(myTasksToday(items, "bob", DAY)).toBe(2);
    });

    it("lists the next reminders, soonest first", () => {
        const now = new Date(2026, 9, 3, 12);
        const list = upcomingReminders(
            [
                reminder({ id: "late", remindAt: new Date(2026, 9, 9).toISOString() }),
                reminder({ id: "past", remindAt: new Date(2026, 9, 2).toISOString() }),
                reminder({ id: "done", isCompleted: true }),
                reminder({ id: "soon" }),
            ],
            now,
        );

        expect(list.map((r) => r.id)).toEqual(["soon", "late"]);
    });

    it("picks 9:00, or the next hour today, for a quick reminder", () => {
        const now = new Date(2026, 9, 3, 14, 20);

        expect(quickReminderDate(new Date(2026, 9, 5), now)?.getHours()).toBe(9);
        expect(quickReminderDate(new Date(2026, 9, 3), now)?.getHours()).toBe(15);
        expect(quickReminderDate(new Date(2026, 9, 2), now)).toBeNull();
    });
});

describe("applyEventChange / isHouseholdEmpty", () => {
    it("adds, replaces and removes events", () => {
        const created = applyEventChange([], { type: "created", householdId: "h1", event: event() });
        const renamed = applyEventChange(created, {
            type: "updated",
            householdId: "h1",
            event: event({ name: "Vaccin" }),
        });

        expect(renamed.map((e) => e.name)).toEqual(["Vaccin"]);
        expect(applyEventChange(renamed, { type: "deleted", householdId: "h1", eventId: "e1" })).toEqual([]);
    });

    it("detects a new household", () => {
        expect(isHouseholdEmpty({ chores: [], events: [], reminders: [] })).toBe(true);
        expect(isHouseholdEmpty({ chores: [chore()], events: [], reminders: [] })).toBe(false);
    });
});

describe("recurring reminders in the calendar", () => {
    it("computes the next date like the back, keeping the end of short months", () => {
        const jan31 = new Date(Date.UTC(2027, 0, 31, 8));

        expect(nextReminderDate(jan31, "monthly")).toEqual(new Date(Date.UTC(2027, 1, 28, 8)));
        expect(nextReminderDate(new Date(Date.UTC(2028, 1, 29, 8)), "yearly")).toEqual(new Date(Date.UTC(2029, 1, 28, 8)));
        expect(nextReminderDate(jan31, "none")).toBeNull();
    });

    it("repeats a weekly reminder until the horizon, each with its own key", () => {
        const weekly = reminder({ recurrence: "weekly" });
        const items = toAgendaItems([], [], [weekly], new Date(2026, 9, 31, 23, 59));

        expect(items.map((item) => item.start.getDate())).toEqual([3, 10, 17, 24, 31]);
        expect(new Set(items.map((item) => item.key)).size).toBe(5);
        expect(items.every((item) => item.id === "r1")).toBe(true);
    });

    it("shows a reminder once without horizon, and a one-time or completed reminder once anyway", () => {
        const until = new Date(2026, 11, 31);

        expect(toAgendaItems([], [], [reminder({ recurrence: "daily" })])).toHaveLength(1);
        expect(reminderOccurrences(reminder(), until)).toHaveLength(1);
        expect(reminderOccurrences(reminder({ recurrence: "daily", isCompleted: true }), until)).toHaveLength(1);
    });

    it("covers the whole visible period, and at least today", () => {
        const today = new Date(2026, 9, 3, 8);

        expect(agendaHorizon("month", today, today)).toEqual(new Date(2026, 10, 1, 23, 59, 59, 999));
        expect(agendaHorizon("week", today, today)).toEqual(new Date(2026, 9, 4, 23, 59, 59, 999));
        expect(agendaHorizon("day", new Date(2026, 8, 1), today)).toEqual(new Date(2026, 9, 3, 23, 59, 59, 999));
    });
});
