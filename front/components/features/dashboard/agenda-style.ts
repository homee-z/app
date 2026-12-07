import { Bell, BrushCleaning, CalendarDays, type LucideIcon } from "lucide-react";
import type { AgendaKind } from "@/lib/dashboard";

export const KIND_CHIP: Record<AgendaKind, string> = {
    chore: "bg-brand-pale text-brand",
    event: "bg-success-tint text-success-dark",
    reminder: "bg-reminder-tint text-reminder",
};

export const KIND_DOT: Record<AgendaKind, string> = {
    chore: "bg-brand",
    event: "bg-success-dark",
    reminder: "bg-reminder",
};

export const KIND_ICON: Record<AgendaKind, LucideIcon> = {
    chore: BrushCleaning,
    event: CalendarDays,
    reminder: Bell,
};
