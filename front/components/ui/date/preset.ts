import { addDays, endOfMonth, endOfWeek, isSameDay, startOfMonth, startOfWeek } from "date-fns";
import type { DateRange } from "react-day-picker";

export const PRESETS = [
    { id: "today", label: "Aujourd'hui", mobile: true },
    { id: "week", label: "Cette semaine", mobile: true },
    { id: "weekend", label: "Ce week-end", mobile: false },
    { id: "month", label: "Ce mois-ci", mobile: true },
    { id: "next30", label: "30 prochains jours", mobile: false },
    { id: "custom", label: "Personnalisé", mobile: true },
] as const;

export type PresetId = (typeof PRESETS)[number]["id"];

const MONDAY = { weekStartsOn: 1 } as const;

export function presetRange(id: PresetId, today: Date): DateRange | undefined {
    switch (id) {
        case "today":
            return { from: today, to: today };
        case "week":
            return { from: startOfWeek(today, MONDAY), to: endOfWeek(today, MONDAY) };
        case "weekend": {
            const saturday = addDays(startOfWeek(today, MONDAY), 5);
            return { from: saturday, to: addDays(saturday, 1) };
        }
        case "month":
            return { from: startOfMonth(today), to: endOfMonth(today) };
        case "next30":
            return { from: today, to: addDays(today, 29) };
        case "custom":
            return undefined;
    }
}

export function activePreset(range: DateRange | undefined, today: Date): PresetId {
    if (!range?.from || !range?.to) return "custom";
    for (const preset of PRESETS) {
        const candidate = presetRange(preset.id, today);
        if (
            candidate?.from &&
            candidate?.to &&
            isSameDay(candidate.from, range.from) &&
            isSameDay(candidate.to, range.to)
        ) {
            return preset.id;
        }
    }
    return "custom";
}