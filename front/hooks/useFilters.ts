"use client";
import { useState } from "react";

export type TaskStatus = "todo" | "inProgress" | "done" | "late";
export type CalendarView = "week" | "month" | "list";
export type DateRange = { from: string; to: string }; // "YYYY-MM-DD"

export type Filters = {
    search: string;
    memberIds: string[];
    statuses: TaskStatus[];
    period: DateRange | null;
    view: CalendarView;
};

const INITIAL_FILTERS: Filters = {
    search: "",
    memberIds: [],
    statuses: [],
    period: null,
    view: "week",
};

export function useFilters(initial: Partial<Filters> = {}) {
    const [filters, setFilters] = useState<Filters>({ ...INITIAL_FILTERS, ...initial });

    const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
    };

    const clearFilter = (key: keyof Filters) => {
        setFilters((prev) => ({...prev, [key] : INITIAL_FILTERS[key]}));
    };

    const reset = () => {
        // tout remettre à zéro SAUF la vue
        setFilters((prev) =>({...INITIAL_FILTERS, view : prev.view }));
    };

    const activeCount = Number(filters.search.trim() !== "") + Number(filters.memberIds.length > 0) + Number(filters.statuses.length > 0) + Number(filters.period !== null); // nombre de filtres actifs, la vue exclue

    return { filters, setFilter, clearFilter, reset, activeCount, hasActive: activeCount > 0 };
}