"use client";

import { useState } from "react";
import { format, isSameDay, isSameMonth } from "date-fns";
import { fr } from "date-fns/locale";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Avatar } from "@/components/ui/avatar/Avatar";
import { AvatarGroup } from "@/components/ui/avatar/AvatarGroup";
import { CheckboxMenu } from "@/components/ui/filters/CheckboxMenu";
import {
    AGENDA_KINDS,
    CALENDAR_VIEWS,
    hourLabel,
    itemsOn,
    KIND_FILTER_LABEL,
    longDate,
    monthDays,
    periodTitle,
    timeLabel,
    weekDays,
    type AgendaFilters,
    type AgendaItem,
    type AgendaKind,
    type CalendarView,
} from "@/lib/dashboard";
import type { Member } from "@/types/household-types";
import { KIND_CHIP, KIND_DOT } from "./agenda-style";

const MONTH_CHIPS = 2;
const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

type CalendarProps = {
    view: CalendarView;
    anchor: Date;
    today: Date;
    items: AgendaItem[];
    filters: AgendaFilters;
    members: Member[];
    memberCounts: Record<string, number>;
    currentUserId: string;
    memberNames: (ids: string[]) => string;
    onViewChange: (view: CalendarView) => void;
    onAnchorChange: (day: Date) => void;
    onShift: (step: 1 | -1) => void;
    onFiltersChange: (filters: AgendaFilters) => void;
    onOpenItem: (item: AgendaItem) => void;
};

const dayAria = (day: Date) => `Voir le ${format(day, "EEEE d MMMM", { locale: fr })}`;

function ViewTabs({ view, onChange, className }: { view: CalendarView; onChange: (v: CalendarView) => void; className: string }) {
    return (
        <div role="radiogroup" aria-label="Vue du calendrier" className={`flex gap-1 rounded-xl bg-segment p-1 ${className}`}>
            {CALENDAR_VIEWS.map((option) => {
                const active = option.value === view;
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChange(option.value)}
                        className={`h-9 flex-1 cursor-pointer rounded-[9px] px-3.5 text-[13px] font-semibold lg:h-7.5 lg:flex-none
                            ${active ? "bg-white text-ink shadow-[0_1px_1.5px_rgba(0,0,0,0.08)]" : "text-ink-soft hover:text-ink"}`}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}

function Filters({
    filters,
    members,
    memberCounts,
    currentUserId,
    onChange,
}: Pick<CalendarProps, "filters" | "members" | "memberCounts" | "currentUserId"> & { onChange: (f: AgendaFilters) => void }) {
    const [open, setOpen] = useState(false);
    const selected = members.filter((member) => filters.memberIds.includes(member.id));
    const shown = selected.length > 0 ? selected : members;
    const label = selected.length === 0 ? "Tout le foyer" : selected.length === 1 ? selected[0].firstName : `${selected.length} membres`;

    const kinds: (AgendaKind | null)[] = [null, ...AGENDA_KINDS];

    return (
        <div className="flex items-center gap-2 lg:flex-wrap lg:gap-2.5 lg:border-b lg:border-line-soft lg:pb-4">
            <div className="relative shrink-0">
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-haspopup="dialog"
                    aria-label={`Filtrer par membre : ${label}`}
                    className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-white pl-1.5 pr-2.5 lg:h-9 lg:gap-2.5 lg:pr-3"
                >
                    <AvatarGroup members={shown} max={3} size={26} currentUserId={currentUserId} />
                    <span className="hidden text-[13px] font-semibold text-ink-strong lg:inline">{label}</span>
                    <ChevronDown size={14} strokeWidth={2.5} className="text-ink-faint" aria-hidden />
                </button>
                <CheckboxMenu
                    open={open}
                    onClose={() => setOpen(false)}
                    title="Filtrer par membre"
                    options={members.map((member) => ({
                        value: member.id,
                        label: member.id === currentUserId ? `${member.firstName} (moi)` : member.firstName,
                        count: memberCounts[member.id] ?? 0,
                        leading: <Avatar firstName={member.firstName} size={28} isMe={member.id === currentUserId} />,
                    }))}
                    selected={filters.memberIds}
                    onApply={(memberIds) => onChange({ ...filters, memberIds })}
                />
            </div>

            <span className="hidden h-5.5 w-px bg-line lg:block" aria-hidden />

            <div role="radiogroup" aria-label="Type" className="flex min-w-0 gap-1.5 overflow-x-auto lg:flex-wrap">
                {kinds.map((kind) => {
                    const active = filters.kind === kind;
                    return (
                        <button
                            key={kind ?? "all"}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => onChange({ ...filters, kind })}
                            className={`flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.75 text-[12.5px] font-semibold lg:h-8 lg:gap-1.75 lg:px-3
                                ${active ? "border-ink-strong bg-ink-strong text-white" : "border-line bg-white text-ink-muted hover:border-ink-faint"}`}
                        >
                            <span className={`size-1.75 rounded-full lg:size-2 ${kind ? KIND_DOT[kind] : "bg-ink-subtle"}`} aria-hidden />
                            {kind ? KIND_FILTER_LABEL[kind] : "Tout"}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function Chip({ item, onOpen, withTime = false }: { item: AgendaItem; onOpen: (item: AgendaItem) => void; withTime?: boolean }) {
    const time = timeLabel(item);
    return (
        <button
            type="button"
            onClick={() => onOpen(item)}
            className={`block w-full cursor-pointer truncate rounded-md px-1.75 py-0.75 text-left text-[11.5px] font-semibold hover:brightness-95
                ${KIND_CHIP[item.kind]} ${item.done ? "line-through opacity-60" : ""}`}
        >
            {withTime && time && <span className="mr-1 font-bold">{time}</span>}
            {item.title}
        </button>
    );
}

function DayNumber({ day, today, muted }: { day: Date; today: Date; muted: boolean }) {
    const isToday = isSameDay(day, today);
    return (
        <span
            className={`flex size-6.5 items-center justify-center rounded-full font-display text-[13px] font-bold
                ${isToday ? "bg-brand text-white" : muted ? "text-ink-ghost" : "text-ink-strong"}`}
        >
            {format(day, "d")}
        </span>
    );
}

function MonthGrid({
    anchor,
    today,
    items,
    onPickDay,
    onOpenItem,
}: {
    anchor: Date;
    today: Date;
    items: AgendaItem[];
    onPickDay: (day: Date) => void;
    onOpenItem: (item: AgendaItem) => void;
}) {
    return (
        <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((weekday) => (
                <span key={weekday} className="px-2 pb-1 text-xs font-bold uppercase tracking-[0.04em] text-ink-faint">
                    {weekday}
                </span>
            ))}
            {monthDays(anchor).map((day) => {
                const inMonth = isSameMonth(day, anchor);
                const isToday = isSameDay(day, today);
                const dayItems = itemsOn(items, day);
                const hidden = dayItems.length - MONTH_CHIPS;
                return (
                    <div
                        key={day.toISOString()}
                        className={`flex min-h-27.5 min-w-0 flex-col items-start gap-1 rounded-xl border p-2
                            ${isToday ? "border-brand bg-brand-glow" : inMonth ? "border-transparent bg-surface" : "border-transparent"}`}
                    >
                        <button
                            type="button"
                            aria-label={dayAria(day)}
                            onClick={() => onPickDay(day)}
                            className="cursor-pointer rounded-full"
                        >
                            <DayNumber day={day} today={today} muted={!inMonth} />
                        </button>
                        {inMonth && dayItems.slice(0, MONTH_CHIPS).map((item) => <Chip key={item.key} item={item} onOpen={onOpenItem} />)}
                        {inMonth && hidden > 0 && (
                            <button
                                type="button"
                                onClick={() => onPickDay(day)}
                                className="cursor-pointer pl-1 text-[11.5px] font-semibold text-ink-faint hover:text-ink"
                            >
                                +{hidden} de plus
                            </button>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

function WeekColumns({
    anchor,
    today,
    items,
    onPickDay,
    onOpenItem,
}: {
    anchor: Date;
    today: Date;
    items: AgendaItem[];
    onPickDay: (day: Date) => void;
    onOpenItem: (item: AgendaItem) => void;
}) {
    return (
        <div className="grid grid-cols-7 gap-1.5">
            {weekDays(anchor).map((day, index) => {
                const isToday = isSameDay(day, today);
                return (
                    <div key={day.toISOString()} className="flex min-w-0 flex-col gap-1.5">
                        <button
                            type="button"
                            aria-label={dayAria(day)}
                            onClick={() => onPickDay(day)}
                            className="flex cursor-pointer items-center gap-1.5 px-2 pb-1"
                        >
                            <span className="text-xs font-bold uppercase tracking-[0.04em] text-ink-faint">{WEEKDAYS[index]}</span>
                            <DayNumber day={day} today={today} muted={false} />
                        </button>
                        <div
                            className={`flex min-h-105 flex-col gap-1 rounded-xl border p-2
                                ${isToday ? "border-brand bg-brand-glow" : "border-transparent bg-surface"}`}
                        >
                            {itemsOn(items, day).map((item) => (
                                <Chip key={item.key} item={item} onOpen={onOpenItem} withTime />
                            ))}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

function DayTimeline({
    day,
    items,
    memberNames,
    onOpenItem,
}: {
    day: Date;
    items: AgendaItem[];
    memberNames: (ids: string[]) => string;
    onOpenItem: (item: AgendaItem) => void;
}) {
    const dayItems = itemsOn(items, day);
    if (dayItems.length === 0) {
        return <p className="px-1 py-6 text-center text-sm text-ink-soft">Rien de prévu ce jour-là.</p>;
    }
    return (
        <ul className="flex flex-col px-1">
            {dayItems.map((item, index) => (
                <li key={item.key} className={`flex items-start gap-3 py-2 ${index > 0 ? "border-t border-skeleton" : ""}`}>
                    <span className="w-11 shrink-0 pt-1.75 text-xs font-bold text-ink-faint">{hourLabel(item)}</span>
                    <button
                        type="button"
                        onClick={() => onOpenItem(item)}
                        className={`flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 rounded-[10px] px-2.5 py-2 text-left hover:brightness-95 ${KIND_CHIP[item.kind]}`}
                    >
                        <span className={`truncate text-[13px] font-bold ${item.done ? "line-through" : ""}`}>{item.title}</span>
                        <span className="shrink-0 text-[11.5px] text-ink-soft">{memberNames(item.memberIds)}</span>
                    </button>
                </li>
            ))}
        </ul>
    );
}

function Dots({ day, items }: { day: Date; items: AgendaItem[] }) {
    const kinds = AGENDA_KINDS.filter((kind) => itemsOn(items, day).some((item) => item.kind === kind));
    return (
        <span className="flex h-1.25 gap-0.75" aria-hidden>
            {kinds.map((kind) => (
                <span key={kind} className={`size-1.25 rounded-full ${KIND_DOT[kind]}`} />
            ))}
        </span>
    );
}

function DayCell({
    day,
    anchor,
    items,
    letter,
    onSelect,
}: {
    day: Date;
    anchor: Date;
    items: AgendaItem[];
    letter?: string;
    onSelect: (day: Date) => void;
}) {
    const selected = isSameDay(day, anchor);
    const inMonth = isSameMonth(day, anchor);
    const count = itemsOn(items, day).length;
    return (
        <button
            type="button"
            aria-pressed={selected}
            aria-label={`${dayAria(day)}${count ? `, ${count} élément${count > 1 ? "s" : ""}` : ""}`}
            onClick={() => onSelect(day)}
            className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl pb-2.5 pt-2 ${letter ? "min-h-16" : "min-h-12"}
                ${selected ? "bg-brand" : "hover:bg-surface"}`}
        >
            {letter && <span className={`text-[11px] font-bold uppercase ${selected ? "text-white" : "text-ink-faint"}`}>{letter}</span>}
            <span
                className={`font-display text-[15px] font-extrabold ${selected ? "text-white" : inMonth ? "text-ink-strong" : "text-ink-ghost"}`}
            >
                {format(day, "d")}
            </span>
            <Dots day={day} items={items} />
        </button>
    );
}

export function Calendar(props: CalendarProps) {
    const { view, anchor, today, items, memberNames, onViewChange, onAnchorChange, onShift, onOpenItem } = props;

    const pickDay = (day: Date) => {
        onAnchorChange(day);
        onViewChange("day");
    };

    const navButton = (step: 1 | -1, desktop: boolean) => {
        const Icon = step === 1 ? ChevronRight : ChevronLeft;
        const label = step === 1 ? "Période suivante" : "Période précédente";
        return (
            <button
                type="button"
                aria-label={label}
                onClick={() => onShift(step)}
                className={
                    desktop
                        ? "flex size-8.5 cursor-pointer items-center justify-center rounded-[10px] border border-line bg-white text-ink-strong hover:border-ink-faint"
                        : "flex h-9 w-11 cursor-pointer items-center justify-center text-ink-strong"
                }
            >
                <Icon size={16} strokeWidth={2.5} aria-hidden />
            </button>
        );
    };

    return (
        <section
            aria-label="Calendrier"
            className="flex flex-col gap-3 rounded-[20px] bg-white px-3 pb-4 pt-3.5 lg:gap-4 lg:border lg:border-line lg:px-6 lg:pb-6 lg:pt-5"
        >
            <div className="hidden flex-wrap items-center justify-between gap-3 lg:flex">
                <div className="flex items-center gap-1.5">
                    {navButton(-1, true)}
                    {navButton(1, true)}
                    <h2 className="px-2 font-display text-lg font-extrabold text-ink" aria-live="polite">
                        {periodTitle(view, anchor)}
                    </h2>
                    <button
                        type="button"
                        onClick={() => onAnchorChange(today)}
                        className="h-7.5 cursor-pointer rounded-lg bg-skeleton px-3 text-[12.5px] font-semibold text-ink-muted hover:text-ink"
                    >
                        Aujourd&apos;hui
                    </button>
                </div>
                <ViewTabs view={view} onChange={onViewChange} className="" />
            </div>
            <ViewTabs view={view} onChange={onViewChange} className="lg:hidden" />

            <Filters
                filters={props.filters}
                members={props.members}
                memberCounts={props.memberCounts}
                currentUserId={props.currentUserId}
                onChange={props.onFiltersChange}
            />

            <div className="flex items-center justify-between px-1 lg:hidden">
                <h2 className="font-display text-[15px] font-extrabold text-ink" aria-live="polite">
                    {view === "day" ? longDate(anchor) : periodTitle(view, anchor)}
                </h2>
                <div className="flex gap-0.5">
                    {navButton(-1, false)}
                    {navButton(1, false)}
                </div>
            </div>

            <div className="hidden lg:block">
                {view === "month" && <MonthGrid anchor={anchor} today={today} items={items} onPickDay={pickDay} onOpenItem={onOpenItem} />}
                {view === "week" && <WeekColumns anchor={anchor} today={today} items={items} onPickDay={pickDay} onOpenItem={onOpenItem} />}
                {view === "day" && <DayTimeline day={anchor} items={items} memberNames={memberNames} onOpenItem={onOpenItem} />}
            </div>

            <div className="lg:hidden">
                {view === "week" && (
                    <div className="grid grid-cols-7 gap-0.5">
                        {weekDays(anchor).map((day) => (
                            <DayCell
                                key={day.toISOString()}
                                day={day}
                                anchor={anchor}
                                items={items}
                                letter={format(day, "EEEEE", { locale: fr })}
                                onSelect={onAnchorChange}
                            />
                        ))}
                    </div>
                )}
                {view === "month" && (
                    <div className="grid grid-cols-7 gap-0.5">
                        {WEEKDAYS.map((weekday) => (
                            <span key={weekday} className="pb-1 text-center text-[11px] font-bold uppercase text-ink-faint">
                                {weekday.charAt(0)}
                            </span>
                        ))}
                        {monthDays(anchor).map((day) => (
                            <DayCell key={day.toISOString()} day={day} anchor={anchor} items={items} onSelect={onAnchorChange} />
                        ))}
                    </div>
                )}
                {view === "day" && <DayTimeline day={anchor} items={items} memberNames={memberNames} onOpenItem={onOpenItem} />}
            </div>
        </section>
    );
}
