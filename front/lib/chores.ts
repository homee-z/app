import { differenceInCalendarDays, endOfWeek, format, isWithinInterval, parseISO, startOfWeek } from "date-fns";
import { fr } from "date-fns/locale";
import type { Chore, ChoreChange, ChoreReminder, ChoreStatus } from "@/types/chore-types";

export const CHORE_STATUSES: ChoreStatus[] = ["todo", "in_progress", "done"];

export const CHORE_TAGS = ["Cuisine", "Ménage", "Linge", "Extérieur", "Courses", "Animaux"];

const byName = (a: string, b: string) => a.localeCompare(b, "fr", { sensitivity: "base" });

export function collectTags(chores: Chore[]): string[] {
    return [...new Set(chores.flatMap((chore) => chore.tags))].sort(byName);
}

export function tagOptions(chores: Chore[]): string[] {
    const extra = collectTags(chores).filter((tag) => !CHORE_TAGS.includes(tag));
    return [...CHORE_TAGS, ...extra];
}

export const STATUS_LABEL: Record<ChoreStatus, string> = {
    todo: "À faire",
    in_progress: "En cours",
    done: "Terminé",
};

export const NEXT_STATUS_ACTION: Record<ChoreStatus, { next: ChoreStatus; label: string }> = {
    todo: { next: "in_progress", label: "Commencer" },
    in_progress: { next: "done", label: "Terminer" },
    done: { next: "todo", label: "Reprendre" },
};

export type ChoreFilters = {
    memberId: string | null;
    tags: string[];
    period: { from: string; to: string } | null;
};

export const NO_FILTERS: ChoreFilters = { memberId: null, tags: [], period: null };

export type DueLabel = { text: string; short: string; tone: "late" | "soon" | "default" | "done" };

export const toDayString = (iso: string) => format(parseISO(iso), "yyyy-MM-dd");

export const dayToIso = (day: string) => new Date(`${day}T12:00:00`).toISOString();

export const REMINDER_OFFSETS = [
    { minutes: 0, label: "Le jour même" },
    { minutes: 1440, label: "La veille" },
    { minutes: 2880, label: "2 jours avant" },
];

export const DEFAULT_REMINDER_TIME = "09:00";

export const reminderAt = (day: string, time: string) => new Date(`${day}T${time}:00`).toISOString();

export const reminderTime = (iso: string) => format(parseISO(iso), "HH:mm");

export const notifyAt = (reminder: ChoreReminder) =>
    new Date(new Date(reminder.remindAt).getTime() - reminder.notifyBeforeMinutes * 60_000);

export function hasActiveFilters(filters: ChoreFilters): boolean {
    return filters.memberId !== null || filters.tags.length > 0 || filters.period !== null;
}

export function filterChores(chores: Chore[], filters: ChoreFilters): Chore[] {
    return chores.filter((chore) => {
        const matchesMember = filters.memberId === null || chore.assignedToId === filters.memberId;

        const matchesTags = filters.tags.length === 0 || chore.tags.some((tag) => filters.tags.includes(tag));

        const day = toDayString(chore.dueDate);
        const matchesPeriod = filters.period === null || (filters.period.from <= day && day <= filters.period.to);

        return matchesMember && matchesTags && matchesPeriod;
    });
}

const byDueDate = (a: Chore, b: Chore) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();

export function groupByStatus(chores: Chore[]): Record<ChoreStatus, Chore[]> {
    const columns: Record<ChoreStatus, Chore[]> = { todo: [], in_progress: [], done: [] };

    for (const chore of chores) {
        columns[chore.status].push(chore);
    }

    columns.todo.sort(byDueDate);
    columns.in_progress.sort(byDueDate);
    columns.done.sort(byDueDate);

    return columns;
}

const shortDay = (date: Date) => {
    const weekday = format(date, "EEEE", { locale: fr }).slice(0, 3);
    return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${format(date, "d")}`;
};

export function dueLabel(chore: Chore, now: Date = new Date()): DueLabel {
    const date = parseISO(chore.dueDate);
    const days = differenceInCalendarDays(date, now);
    const day = shortDay(date);

    if (chore.status === "done") return { text: day, short: day, tone: "done" };
    if (days < 0) return { text: `En retard · ${day}`, short: "En retard", tone: "late" };
    if (days === 0) return { text: "Aujourd'hui", short: "Aujourd'hui", tone: "soon" };
    if (days === 1) return { text: "Demain", short: "Demain", tone: "default" };
    return { text: day, short: day, tone: "default" };
}

export function currentWeek(now: Date = new Date()) {
    const from = startOfWeek(now, { weekStartsOn: 1 });
    const to = endOfWeek(now, { weekStartsOn: 1 });
    const label = (date: Date) => format(date, "d MMM", { locale: fr });
    return {
        contains: (iso: string) => isWithinInterval(parseISO(iso), { start: from, end: to }),
        long: `Semaine du ${label(from)} au ${label(to)}`,
        short: `${label(from)} – ${label(to)}`,
    };
}

export function applyChoreChange(chores: Chore[], change: ChoreChange): Chore[] {
    if (change.type === "deleted") {
        return chores.filter((chore) => chore.id !== change.choreId);
    }

    const exists = chores.some((chore) => chore.id === change.chore.id);
    if (!exists) return [...chores, change.chore];

    return chores.map((chore) => (chore.id === change.chore.id ? change.chore : chore));
}
