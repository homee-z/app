"use client";

import { useId, useRef, useState } from "react";
import { Calendar, X } from "lucide-react";
import { DayPicker, type DateRange as DayRange } from "react-day-picker";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { Button } from "@/components/ui/Button";
import { ResponsivePanel } from "@/components/ui/ResponsivePanel";
import { useDismiss } from "@/hooks/useDismiss";
import type { DateRange } from "@/hooks/useFilters";
import { PRESETS, activePreset, presetRange, type PresetId } from "./preset";

const NAV_BUTTON =
    "flex size-7 cursor-pointer items-center justify-center rounded-lg text-ink-600 ds-md:border ds-md:border-sand-300 ds-md:hover:border-ink-900";

const RANGE_EDGE =
    "bg-orange-50 [&>button]:rounded-[10px] [&>button]:bg-orange-500 [&>button]:font-semibold [&>button]:text-white";

// Mobile d'abord (cases qui s'étalent sur toute la largeur),
// puis tailles fixes à partir de ds-md (desktop)
const CALENDAR_CLASSES = {
    root: "relative w-full ds-md:mx-auto ds-md:w-fit",
    months: "relative flex w-full gap-7",
    month: "w-full space-y-2 ds-md:w-auto",
    month_caption: "flex h-7 items-center justify-center text-sm font-bold text-ink-900",
    caption_label: "capitalize",
    nav: "absolute inset-x-0 top-0 z-10 flex items-center justify-between",
    button_previous: NAV_BUTTON,
    button_next: NAV_BUTTON,
    month_grid: "w-full table-fixed border-collapse ds-md:w-auto ds-md:table-auto",
    weekday: "h-8 p-0 text-[11px] font-normal text-ink-400 ds-md:w-9",
    day: "h-9 p-0 text-center text-sm ds-md:size-9",
    day_button:
        "h-9 w-full cursor-pointer rounded-[10px] hover:bg-sand-100 ds-md:size-9",
    range_start: `rounded-l-[10px] ${RANGE_EDGE}`,
    range_end: `rounded-r-[10px] ${RANGE_EDGE}`,
    range_middle:
        "bg-orange-50 [&>button]:rounded-none [&>button]:font-semibold [&>button]:text-orange-600 [&>button]:hover:bg-orange-50",
    today: "[&>button]:ring-[1.5px] [&>button]:ring-inset [&>button]:ring-orange-500",
    disabled: "opacity-30",
};

const short = (d: Date) => format(d, "d MMM", { locale: fr });
const withYear = (d: Date) => format(d, "d MMM yyyy", { locale: fr });
const toISO = (d: Date) => format(d, "yyyy-MM-dd");
const plural = (n: number) => `${n} jour${n > 1 ? "s" : ""}`;

type DateRangePickerProps = {
    label: string;
    value: DateRange | null;
    onChange: (value: DateRange | null) => void;
    error?: string;
    disabled?: boolean;
};

export function DateRangePicker({
    label,
    value,
    onChange,
    error,
    disabled = false,
}: DateRangePickerProps) {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState<DayRange | undefined>();
    const [month, setMonth] = useState(new Date());
    const rootRef = useRef<HTMLDivElement>(null);
    const errorId = useId();
    useDismiss(rootRef, open, () => setOpen(false));

    const today = new Date();
    const from = draft?.from;
    const to = draft?.to;
    const days = from && to ? differenceInCalendarDays(to, from) + 1 : 0;
    const current = activePreset(draft, today);

    const openPanel = () => {
        const start = value
            ? { from: parseISO(value.from), to: parseISO(value.to) }
            : undefined;
        setDraft(start);
        setMonth(start?.from ?? new Date());
        setOpen(true);
    };

    const pick = (id: PresetId) => {
        const range = presetRange(id, today);
        setDraft(range);
        if (range?.from) setMonth(range.from);
    };

    const apply = () => {
        if (!from || !to) return;
        onChange({ from: toISO(from), to: toISO(to) });
        setOpen(false);
    };

    const calendarProps = {
        mode: "range" as const,
        selected: draft,
        onSelect: setDraft,
        month,
        onMonthChange: setMonth,
        locale: fr,
        weekStartsOn: 1 as const,
        classNames: CALENDAR_CLASSES,
        formatters: {
            formatWeekdayName: (date: Date) => format(date, "EEEEE", { locale: fr }),
        },
    };

    const fieldText = value
        ? `${short(parseISO(value.from))} → ${withYear(parseISO(value.to))}`
        : "Choisir des dates";

    let borderTone = "border-sand-300";
    if (error) borderTone = "border-red-500";
    else if (open) borderTone = "border-orange-500";

    return (
        <div>
            <div ref={rootRef} className="relative">
                <p className="mb-1.5 text-sm font-semibold text-ink-900">{label}</p>

                <div
                    className={`flex items-center rounded-[10px] border-[1.5px] ${borderTone} ${
                        disabled ? "bg-sand-100" : "bg-sand-50"
                    }`}
                >
                    <button
                        type="button"
                        disabled={disabled}
                        aria-haspopup="dialog"
                        aria-expanded={open}
                        aria-describedby={error ? errorId : undefined}
                        onClick={() => (open ? setOpen(false) : openPanel())}
                        className="flex flex-1 cursor-pointer items-center gap-2 px-3 py-2.5 text-left text-sm disabled:cursor-not-allowed"
                    >
                        <Calendar
                            className={`size-4 ${error ? "text-red-500" : "text-ink-400"}`}
                        />
                        <span className={value ? "text-ink-900" : "text-ink-300"}>
                            {fieldText}
                        </span>
                    </button>

                    {value && !disabled && (
                        <button
                            type="button"
                            aria-label="Effacer la période"
                            onClick={() => onChange(null)}
                            className="cursor-pointer px-3 text-ink-400"
                        >
                            <X className="size-4" />
                        </button>
                    )}
                </div>

                <ResponsivePanel
                    open={open}
                    onClose={() => setOpen(false)}
                    title="Choisir une période"
                    className="ds-md:left-0 ds-md:w-max"
                    footer={
                        <Button onClick={apply} disabled={!from || !to} className="w-full">
                            {`Appliquer${days ? ` · ${plural(days)}` : ""}`}
                        </Button>
                    }
                >
                    <div className="ds-md:flex">
                        <ul className="hidden w-40 shrink-0 space-y-0.5 border-r border-sand-300 p-2 ds-md:block">
                            {PRESETS.map((p) => (
                                <li key={p.id}>
                                    <button
                                        type="button"
                                        onClick={() => pick(p.id)}
                                        className={`w-full cursor-pointer rounded-lg px-2.5 py-2 text-left text-sm ${
                                            current === p.id
                                                ? "bg-orange-50 font-semibold text-orange-600"
                                                : "text-ink-900 hover:bg-sand-50"
                                        }`}
                                    >
                                        {p.label}
                                    </button>
                                </li>
                            ))}
                        </ul>

                        <div>
                            <div className="flex flex-wrap gap-2 pb-4 ds-md:hidden">
                                {PRESETS.filter((p) => p.mobile).map((p) => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => pick(p.id)}
                                        className={`cursor-pointer rounded-full border-[1.5px] px-3 py-1.5 text-sm font-semibold ${
                                            current === p.id
                                                ? "border-orange-500 bg-orange-50 text-orange-600"
                                                : "border-sand-300 bg-white text-ink-900"
                                        }`}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>

                            <div className="ds-md:hidden">
                                <DayPicker {...calendarProps} numberOfMonths={1} />
                            </div>
                            <div className="hidden p-4 ds-md:block">
                                <DayPicker {...calendarProps} numberOfMonths={2} />
                            </div>

                            <div className="hidden items-center justify-between gap-6 border-t border-sand-300 px-4 py-3 ds-md:flex">
                                <span className="text-sm font-bold text-ink-900">
                                    {from && to
                                        ? `${short(from)} → ${short(to)} · ${plural(days)}`
                                        : "Choisissez les dates"}
                                </span>
                                <div className="flex gap-2">
                                    <Button variant="secondary" onClick={() => setOpen(false)}>
                                        Annuler
                                    </Button>
                                    <Button onClick={apply} disabled={!from || !to}>
                                        Appliquer
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </ResponsivePanel>
            </div>

            {error && (
                <p id={errorId} className="mt-1.5 text-xs text-red-500">
                    {error}
                </p>
            )}
        </div>
    );
}