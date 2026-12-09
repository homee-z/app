"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { BellOff, Check, ChevronDown, Coffee, Plus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar/Avatar";
import { Spinner } from "@/components/ui/loading/Spinner";
import { KIND_LABEL, timeLabel, type AgendaItem } from "@/lib/dashboard";
import type { Reminder } from "@/types/reminder-types";
import { KIND_CHIP, KIND_ICON } from "./agenda-style";

const CARD = "flex flex-col gap-3.5 bg-white lg:rounded-[20px] lg:border lg:border-line lg:p-6";

type TodayPanelProps = {
    layout: "desktop" | "mobile";
    title: string;
    items: AgendaItem[];
    currentUserId: string;
    memberNames: (ids: string[]) => string;
    canToggle: (item: AgendaItem) => boolean;
    onToggle: (item: AgendaItem) => void;
    onOpen: (item: AgendaItem) => void;
};

const meta = (item: AgendaItem, names: string) => [timeLabel(item), names].filter(Boolean).join(" · ");

function EmptyDay({ title }: { title: string }) {
    return (
        <div className="flex flex-col items-center gap-2 py-6 text-center">
            <span className="flex size-10 items-center justify-center rounded-xl bg-skeleton text-ink-soft">
                <Coffee size={18} aria-hidden />
            </span>
            <p className="text-sm font-semibold text-ink">
                {title === "Aujourd'hui" ? "Rien de prévu aujourd’hui" : "Rien de prévu ce jour-là"}
            </p>
            <p className="text-[13px] text-ink-soft">Profitez-en, ou ajoutez une corvée ou un événement.</p>
        </div>
    );
}

function CheckBox({ item, enabled, round, onToggle }: { item: AgendaItem; enabled: boolean; round: boolean; onToggle: () => void }) {
    if (item.kind === "event")
        return round ? <span className="size-11 shrink-0" aria-hidden /> : <span className="size-5.5 shrink-0" aria-hidden />;
    const label = `${item.done ? "Rouvrir" : "Terminer"} « ${item.title} »`;
    const box = round
        ? `size-6.5 rounded-full border-2 ${item.done ? "border-brand bg-brand" : "border-line-strong bg-white"}`
        : `size-5.5 rounded-[7px] border ${item.done ? "border-brand bg-brand" : "border-line-strong bg-white"}`;
    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={item.done}
            aria-label={label}
            disabled={!enabled}
            onClick={onToggle}
            className={`flex shrink-0 cursor-pointer items-center justify-center disabled:cursor-not-allowed disabled:opacity-50 ${round ? "size-11" : ""}`}
        >
            <span className={`flex items-center justify-center text-white ${box}`}>
                {item.done && <Check size={round ? 15 : 13} strokeWidth={3.5} aria-hidden />}
            </span>
        </button>
    );
}

export function TodayPanel({ layout, title, items, currentUserId, memberNames, canToggle, onToggle, onOpen }: TodayPanelProps) {
    const [showDone, setShowDone] = useState(false);
    const checkable = items.filter((item) => item.kind !== "event");
    const done = checkable.filter((item) => item.done).length;
    const todo = checkable.length - done;
    const open = items.filter((item) => !item.done);
    const finished = items.filter((item) => item.done);
    const firstName = (item: AgendaItem) => memberNames(item.memberIds.slice(0, 1));

    if (layout === "desktop") {
        return (
            <section aria-label={title} className={`${CARD} hidden lg:flex`}>
                <header className="flex flex-col gap-0.5">
                    <h2 className="font-display text-base font-extrabold text-ink">{title}</h2>
                    <p className="text-[13px] text-ink-faint">
                        {todo} à faire · {done} terminée{done > 1 ? "s" : ""}
                    </p>
                </header>
                {items.length === 0 ? (
                    <EmptyDay title={title} />
                ) : (
                    <ul className="flex flex-col">
                        {items.map((item, index) => (
                            <li key={item.key} className={`flex items-center gap-3 py-3 ${index > 0 ? "border-t border-line-soft" : ""}`}>
                                <CheckBox item={item} enabled={canToggle(item)} round={false} onToggle={() => onToggle(item)} />
                                <button
                                    type="button"
                                    onClick={() => onOpen(item)}
                                    className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.75 text-left"
                                >
                                    <span
                                        className={`truncate text-sm font-semibold ${item.done ? "text-ink-subtle line-through" : "text-ink-strong"}`}
                                    >
                                        {item.title}
                                    </span>
                                    <span className="flex items-center gap-2">
                                        <span className={`rounded-md px-1.75 py-0.5 text-[11px] font-bold ${KIND_CHIP[item.kind]}`}>
                                            {KIND_LABEL[item.kind]}
                                        </span>
                                        <span className="truncate text-[12.5px] text-ink-faint">
                                            {meta(item, memberNames(item.memberIds))}
                                        </span>
                                    </span>
                                </button>
                                {item.memberIds[0] && (
                                    <Avatar firstName={firstName(item)} size={28} isMe={item.memberIds[0] === currentUserId} />
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        );
    }

    return (
        <section aria-label={title} className="flex flex-col gap-3 lg:hidden">
            <header className="flex items-end justify-between px-0.5">
                <div className="flex flex-col gap-0.5">
                    <h2 className="font-display text-[17px] font-extrabold text-ink">{title}</h2>
                    <p className="text-[12.5px] text-ink-faint">{todo} à faire</p>
                </div>
                {checkable.length > 0 && (
                    <span className="font-display text-[13px] font-extrabold text-brand">
                        {done}/{checkable.length}
                    </span>
                )}
            </header>
            {checkable.length > 0 && (
                <div
                    className="h-1.5 overflow-hidden rounded-full bg-line-soft"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={checkable.length}
                    aria-valuenow={done}
                    aria-label="Avancement du jour"
                >
                    <div
                        className="h-full rounded-full bg-brand transition-[width]"
                        style={{ width: `${(done / checkable.length) * 100}%` }}
                    />
                </div>
            )}
            {items.length === 0 ? (
                <div className="rounded-2xl bg-white">
                    <EmptyDay title={title} />
                </div>
            ) : (
                <>
                    <ul className="flex flex-col gap-3">
                        {(showDone ? [...open, ...finished] : open).map((item) => {
                            const Icon = KIND_ICON[item.kind];
                            const time = timeLabel(item);
                            return (
                                <li
                                    key={item.key}
                                    className="flex items-center gap-3 rounded-2xl bg-white py-3 pl-3 pr-1.5 shadow-[0_1px_1px_rgba(32,36,27,0.05)]"
                                >
                                    <span
                                        className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${KIND_CHIP[item.kind]}`}
                                    >
                                        <Icon size={18} aria-hidden />
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => onOpen(item)}
                                        className="flex min-w-0 flex-1 cursor-pointer flex-col gap-1 text-left"
                                    >
                                        <span
                                            className={`truncate text-[15px] font-semibold ${item.done ? "text-ink-subtle line-through" : "text-ink-strong"}`}
                                        >
                                            {item.title}
                                        </span>
                                        <span className="flex items-center gap-1.5 text-[12.5px]">
                                            {item.memberIds[0] && (
                                                <Avatar firstName={firstName(item)} size={20} isMe={item.memberIds[0] === currentUserId} />
                                            )}
                                            <span className="truncate text-ink-soft">{memberNames(item.memberIds)}</span>
                                            {time && (
                                                <>
                                                    <span className="text-ink-ghost" aria-hidden>
                                                        ·
                                                    </span>
                                                    <span className="font-semibold text-ink-strong">{time}</span>
                                                </>
                                            )}
                                        </span>
                                    </button>
                                    <CheckBox item={item} enabled={canToggle(item)} round onToggle={() => onToggle(item)} />
                                </li>
                            );
                        })}
                    </ul>
                    {finished.length > 0 && (
                        <button
                            type="button"
                            aria-expanded={showDone}
                            onClick={() => setShowDone((value) => !value)}
                            className="flex h-11 cursor-pointer items-center gap-1.5 self-start pl-0.5 text-[13px] font-bold text-ink-faint"
                        >
                            Terminées · {finished.length}
                            <ChevronDown size={14} strokeWidth={2.5} className={showDone ? "rotate-180" : ""} aria-hidden />
                        </button>
                    )}
                </>
            )}
        </section>
    );
}

type UpcomingRemindersProps = {
    reminders: Reminder[];
    day: Date;
    canCreate: boolean;
    memberNames: (ids: string[]) => string;
    onCreate: (title: string) => Promise<void>;
};

export function UpcomingReminders({ reminders, day, canCreate, memberNames, onCreate }: UpcomingRemindersProps) {
    const [title, setTitle] = useState("");
    const [saving, setSaving] = useState(false);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const trimmed = title.trim();
        if (!trimmed) return;
        setSaving(true);
        try {
            await onCreate(trimmed);
            setTitle("");
        } finally {
            setSaving(false);
        }
    };

    return (
        <section aria-label="Rappels à venir" className={CARD}>
            <h2 className="font-display text-base font-extrabold text-ink">Rappels à venir</h2>
            {canCreate && (
                <form onSubmit={submit} className="flex gap-2">
                    <input
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        maxLength={200}
                        aria-label="Titre du nouveau rappel"
                        placeholder={`Nouveau rappel le ${format(day, "d MMM", { locale: fr }).replace(/\.$/, "")}…`}
                        className="min-w-0 flex-1 rounded-[10px] border border-line bg-surface px-3.5 py-2.75 text-[13.5px] text-ink-strong outline-none placeholder:text-placeholder focus:border-brand"
                    />
                    <button
                        type="submit"
                        aria-label="Ajouter le rappel"
                        disabled={saving || !title.trim()}
                        className="flex w-10.5 shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-brand-pale text-brand enabled:hover:bg-brand-tint disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {saving ? <Spinner tone="brand" /> : <Plus size={20} strokeWidth={2.75} aria-hidden />}
                    </button>
                </form>
            )}
            {reminders.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-5 text-center">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-reminder-tint text-reminder">
                        <BellOff size={18} aria-hidden />
                    </span>
                    <p className="text-sm font-semibold text-ink">Aucun rappel à venir</p>
                    <p className="text-[13px] text-ink-soft">
                        {canCreate ? "Ajoutez-en un ci-dessus pour ne rien oublier." : "Les rappels du foyer apparaîtront ici."}
                    </p>
                </div>
            ) : (
                <ul className="flex flex-col">
                    {reminders.map((reminder, index) => {
                        const at = parseISO(reminder.remindAt);
                        return (
                            <li key={reminder.id} className={index > 0 ? "border-t border-line-soft" : ""}>
                                <Link href="/rappels" className="flex items-center gap-3 py-2.5 hover:opacity-80">
                                    <span className="flex w-10.5 shrink-0 flex-col items-center rounded-[10px] bg-skeleton py-1">
                                        <span className="text-[10.5px] font-bold uppercase text-ink-faint">
                                            {format(at, "EEE", { locale: fr }).replace(".", "")}
                                        </span>
                                        <span className="font-display text-[15px] font-extrabold text-ink-strong">{format(at, "d")}</span>
                                    </span>
                                    <span className="flex min-w-0 flex-col gap-0.5">
                                        <span className="truncate text-[13.5px] font-semibold text-ink">{reminder.title}</span>
                                        <span className="truncate text-[12.5px] text-ink-faint">
                                            {format(at, "HH:mm")} · {memberNames(reminder.recipientIds)}
                                        </span>
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
