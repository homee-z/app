import {
    addDays,
    addMonths,
    addWeeks,
    eachDayOfInterval,
    endOfDay,
    endOfMonth,
    endOfWeek,
    format,
    isSameDay,
    isSameMonth,
    parseISO,
    startOfDay,
    startOfMonth,
    startOfWeek,
} from "date-fns";
import { fr } from "date-fns/locale";
import type { Chore } from "@/types/chore-types";
import type { CalendarEvent, EventChange } from "@/types/event-types";
import type { HouseholdMember, Member } from "@/types/household-types";
import type { Reminder } from "@/types/reminder-types";

export type DashboardData = {
    chores: Chore[];
    events: CalendarEvent[];
    reminders: Reminder[];
    members: HouseholdMember[];
};

export type AgendaKind = "chore" | "event" | "reminder";

export type CalendarView = "day" | "week" | "month";

export interface AgendaItem {
    key: string;
    kind: AgendaKind;
    id: string;
    title: string;
    start: Date;
    end: Date;
    timed: boolean;
    memberIds: string[];
    done: boolean;
}

export type AgendaFilters = {
    kind: AgendaKind | null;
    memberIds: string[];
};

export const NO_AGENDA_FILTERS: AgendaFilters = { kind: null, memberIds: [] };

export const AGENDA_KINDS: AgendaKind[] = ["chore", "event", "reminder"];

export const KIND_LABEL: Record<AgendaKind, string> = {
    chore: "Corvée",
    event: "Événement",
    reminder: "Rappel",
};

export const KIND_FILTER_LABEL: Record<AgendaKind, string> = {
    chore: "Corvées",
    event: "Événements",
    reminder: "Rappels",
};

export const CALENDAR_VIEWS: { value: CalendarView; label: string }[] = [
    { value: "day", label: "Jour" },
    { value: "week", label: "Semaine" },
    { value: "month", label: "Mois" },
];

const WEEK = { weekStartsOn: 1 } as const;

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const toMembers = (members: HouseholdMember[]): Member[] =>
    members
        .filter((member) => member.status === "active")
        .map((member) => ({ id: member.userId, firstName: member.firstName, role: member.role }));

const MAX_OCCURRENCES = 400;

// Même calcul que le back (en UTC) : le 31 janvier devient le 28 février, le 29 février le 28 l'année suivante.
export function nextReminderDate(date: Date, recurrence: Reminder["recurrence"]): Date | null {
    if (recurrence === "none") return null;
    const next = new Date(date);
    if (recurrence === "daily" || recurrence === "weekly") {
        next.setUTCDate(next.getUTCDate() + (recurrence === "daily" ? 1 : 7));
        return next;
    }
    const day = next.getUTCDate();
    next.setUTCDate(1);
    next.setUTCMonth(next.getUTCMonth() + (recurrence === "monthly" ? 1 : 12));
    const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
    next.setUTCDate(Math.min(day, lastDay));
    return next;
}

// La prochaine échéance, puis les suivantes d'un rappel répété jusqu'à `until`.
export function reminderOccurrences(reminder: Reminder, until?: Date): Date[] {
    const first = parseISO(reminder.remindAt);
    const dates = [first];
    if (!until || reminder.isCompleted) return dates;
    let next = nextReminderDate(first, reminder.recurrence);
    while (next && next <= until && dates.length < MAX_OCCURRENCES) {
        dates.push(next);
        next = nextReminderDate(next, reminder.recurrence);
    }
    return dates;
}

// Dernier jour affiché par le calendrier (au moins la fin d'aujourd'hui), pour y répéter les rappels.
export function agendaHorizon(view: CalendarView, anchor: Date, today: Date = new Date()): Date {
    const lastShown = view === "month" ? monthDays(anchor).at(-1)! : view === "week" ? endOfWeek(anchor, WEEK) : anchor;
    const end = endOfDay(lastShown);
    const endOfToday = endOfDay(today);
    return end > endOfToday ? end : endOfToday;
}

// Avec `until`, un rappel répété apparaît à chacune de ses dates jusqu'à `until` ; sans, une seule fois.
export function toAgendaItems(
    chores: Chore[],
    events: CalendarEvent[],
    reminders: Reminder[],
    until?: Date,
): AgendaItem[] {
    const fromChores = chores.map((chore): AgendaItem => {
        const day = parseISO(chore.dueDate);
        return {
            key: `chore:${chore.id}`,
            kind: "chore",
            id: chore.id,
            title: chore.name,
            start: day,
            end: day,
            timed: false,
            memberIds: [chore.assignedToId],
            done: chore.status === "done",
        };
    });

    const fromEvents = events.map((event): AgendaItem => ({
        key: `event:${event.id}`,
        kind: "event",
        id: event.id,
        title: event.name,
        start: parseISO(event.startDate),
        end: parseISO(event.endDate),
        timed: true,
        memberIds: [event.assignedToId],
        done: false,
    }));

    const fromReminders = reminders
        .filter((reminder) => !reminder.isPaused)
        .flatMap((reminder) =>
            reminderOccurrences(reminder, until).map(
                (at, index): AgendaItem => ({
                    key: index === 0 ? `reminder:${reminder.id}` : `reminder:${reminder.id}:${at.getTime()}`,
                    kind: "reminder",
                    id: reminder.id,
                    title: reminder.title,
                    start: at,
                    end: at,
                    timed: true,
                    memberIds: reminder.recipientIds,
                    done: reminder.isCompleted,
                }),
            ),
        );

    return [...fromChores, ...fromEvents, ...fromReminders];
}

export function filterAgenda(items: AgendaItem[], filters: AgendaFilters): AgendaItem[] {
    return items.filter((item) => {
        const matchesKind = filters.kind === null || item.kind === filters.kind;
        const matchesMember = filters.memberIds.length === 0 || item.memberIds.some((id) => filters.memberIds.includes(id));
        return matchesKind && matchesMember;
    });
}

const byTime = (a: AgendaItem, b: AgendaItem) => {
    if (a.timed !== b.timed) return a.timed ? -1 : 1;
    return a.start.getTime() - b.start.getTime() || a.title.localeCompare(b.title, "fr");
};

export const occursOn = (item: AgendaItem, day: Date) => item.start <= endOfDay(day) && item.end >= startOfDay(day);

export const itemsOn = (items: AgendaItem[], day: Date) => items.filter((item) => occursOn(item, day)).sort(byTime);

export const monthDays = (anchor: Date) =>
    eachDayOfInterval({
        start: startOfWeek(startOfMonth(anchor), WEEK),
        end: endOfWeek(endOfMonth(anchor), WEEK),
    });

export const weekDays = (anchor: Date) => eachDayOfInterval({ start: startOfWeek(anchor, WEEK), end: endOfWeek(anchor, WEEK) });

export function shiftAnchor(view: CalendarView, anchor: Date, step: 1 | -1): Date {
    if (view === "day") return addDays(anchor, step);
    if (view === "week") return addWeeks(anchor, step);
    return addMonths(anchor, step);
}

export function periodTitle(view: CalendarView, anchor: Date): string {
    if (view === "day") return capitalize(format(anchor, "EEEE d MMMM", { locale: fr }));
    if (view === "month") return capitalize(format(anchor, "MMMM yyyy", { locale: fr }));
    const [first, last] = [startOfWeek(anchor, WEEK), endOfWeek(anchor, WEEK)];
    if (isSameMonth(first, last)) return `${format(first, "d")} – ${format(last, "d MMMM", { locale: fr })}`;
    return `${format(first, "d MMM", { locale: fr })} – ${format(last, "d MMM", { locale: fr })}`;
}

export const dayTitle = (day: Date, today: Date = new Date()) =>
    isSameDay(day, today) ? "Aujourd'hui" : capitalize(format(day, "EEEE d MMMM", { locale: fr }));

export const longDate = (day: Date) => capitalize(format(day, "EEEE d MMMM", { locale: fr }));

export const timeLabel = (item: AgendaItem) => (item.timed ? format(item.start, "HH:mm") : null);

export const hourLabel = (item: AgendaItem) => (item.timed ? format(item.start, "HH'h'") : "—");

export function myTasksToday(items: AgendaItem[], userId: string, today: Date = new Date()): number {
    return itemsOn(items, today).filter((item) => item.kind !== "event" && !item.done && item.memberIds.includes(userId)).length;
}

export function upcomingReminders(reminders: Reminder[], now: Date = new Date(), limit = 5): Reminder[] {
    return reminders
        .filter((reminder) => !reminder.isPaused && !reminder.isCompleted && parseISO(reminder.remindAt) >= now)
        .sort((a, b) => parseISO(a.remindAt).getTime() - parseISO(b.remindAt).getTime())
        .slice(0, limit);
}

export function quickReminderDate(day: Date, now: Date = new Date()): Date | null {
    const morning = new Date(day);
    morning.setHours(9, 0, 0, 0);
    if (morning > now) return morning;
    if (!isSameDay(day, now)) return null;
    const nextHour = new Date(now);
    nextHour.setHours(now.getHours() + 1, 0, 0, 0);
    return isSameDay(nextHour, day) ? nextHour : null;
}

export function applyEventChange(events: CalendarEvent[], change: EventChange): CalendarEvent[] {
    if (change.type === "deleted") return events.filter((event) => event.id !== change.eventId);
    const exists = events.some((event) => event.id === change.event.id);
    if (!exists) return [...events, change.event];
    return events.map((event) => (event.id === change.event.id ? change.event : event));
}

export const isHouseholdEmpty = (data: Pick<DashboardData, "chores" | "events" | "reminders">) =>
    data.chores.length === 0 && data.events.length === 0 && data.reminders.length === 0;
