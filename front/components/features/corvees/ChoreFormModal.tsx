"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { Bell, Calendar, Link, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Switch } from "@/components/ui/Switch";
import { TagToggle } from "@/components/ui/tag/TagToggle";
import { useDismiss } from "@/hooks/useDismiss";
import {
    CHORE_STATUSES,
    dayToIso,
    DEFAULT_REMINDER_TIME,
    notifyAt,
    REMINDER_OFFSETS,
    reminderAt,
    reminderTime,
    STATUS_LABEL,
    toDayString,
} from "@/lib/chores";
import { frenchError } from "@/lib/errors";
import type { Chore, ChoreReminder, ChoreStatus, CreateChoreInput } from "@/types/chore-types";
import type { Member } from "@/types/household-types";
import type { ShoppingList } from "@/types/shopping-list-types";

const NAME_MAX = 100;

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export type ChoreFormValues = {
    input: CreateChoreInput;
    status: ChoreStatus;
    shoppingListId: string | null;
};

type ChoreFormModalProps = {
    chore: Chore | null;
    members: Member[];
    currentUserId: string;
    shoppingLists: ShoppingList[];
    itemCounts: Record<string, number>;
    tagOptions: string[];
    initialStatus: ChoreStatus;
    canDelete: boolean;
    canChangeStatus: boolean;
    onClose: () => void;
    onSubmit: (values: ChoreFormValues) => Promise<void>;
    onDelete: (chore: Chore) => void;
};

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-2">
            <p className="text-[13px] font-semibold text-ink">
                {label}
                {hint && <span className="font-medium text-ink-faint"> · {hint}</span>}
            </p>
            {children}
        </div>
    );
}

export function ChoreFormModal({
    chore, members, currentUserId, shoppingLists, itemCounts, tagOptions, initialStatus, canDelete, canChangeStatus, onClose, onSubmit, onDelete,
}: ChoreFormModalProps) {
    const isEdit = chore !== null;
    const titleId = useId();
    const dateRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    const linkedList = chore ? shoppingLists.find((list) => list.choreId === chore.id) ?? null : null;

    const [name, setName] = useState(chore?.name ?? "");
    const [assignedToId, setAssignedToId] = useState<string>(chore?.assignedToId ?? currentUserId);
    const [dueDate, setDueDate] = useState(chore ? toDayString(chore.dueDate) : format(new Date(), "yyyy-MM-dd"));
    const [tags, setTags] = useState<string[]>(chore?.tags ?? []);
    const [status, setStatus] = useState<ChoreStatus>(chore?.status ?? initialStatus);
    const [shoppingListId, setShoppingListId] = useState<string | null>(linkedList?.id ?? null);
    const [pickingList, setPickingList] = useState(false);
    const [reminderOn, setReminderOn] = useState(chore?.reminder != null);
    const [notifyBefore, setNotifyBefore] = useState(chore?.reminder?.notifyBeforeMinutes ?? 0);
    const [time, setTime] = useState(chore?.reminder ? reminderTime(chore.reminder.remindAt) : DEFAULT_REMINDER_TIME);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    useDismiss(listRef, pickingList, () => setPickingList(false));

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [onClose]);

    const selectedList = shoppingLists.find((list) => list.id === shoppingListId) ?? null;
    const availableLists = shoppingLists.filter((list) => list.choreId === null || list.choreId === chore?.id);
    const listLocked = linkedList !== null;

    const toggleTag = (tag: string) =>
        setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));

    const openDatePicker = () => {
        const input = dateRef.current;
        if (!input) return;
        if (typeof input.showPicker === "function") input.showPicker();
        else input.focus();
    };

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();

        const trimmed = name.trim();
        if (!trimmed) return setError("Donnez un nom à la corvée.");
        if (!dueDate) return setError("Choisissez une date.");
        if (reminderOn && !time) return setError("Choisissez l’heure du rappel.");

        const reminder: ChoreReminder | null = reminderOn
            ? { remindAt: reminderAt(dueDate, time), notifyBeforeMinutes: notifyBefore }
            : null;
        const rescheduled =
            reminder !== null &&
            (reminder.remindAt !== chore?.reminder?.remindAt || reminder.notifyBeforeMinutes !== chore?.reminder?.notifyBeforeMinutes);
        if (reminder && rescheduled && notifyAt(reminder) <= new Date()) {
            return setError("L’heure du rappel est déjà passée.");
        }

        setError(null);
        setSaving(true);
        try {
            await onSubmit({
                input: { name: trimmed, assignedToId, dueDate: dayToIso(dueDate), tags, reminder },
                status,
                shoppingListId,
            });
        } catch (err) {
            setError(frenchError(err));
        } finally {
            setSaving(false);
        }
    };

    const date = dueDate ? parseISO(dueDate) : null;

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 lg:items-center lg:p-4" onClick={onClose}>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                onClick={(event) => event.stopPropagation()}
                className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white px-5 pb-6 pt-3.5
                    shadow-[0_20px_60px_-20px_rgba(0,0,0,0.35)] lg:max-h-[90dvh] lg:w-120 lg:rounded-3xl lg:p-8"
            >
                <span className="mx-auto mb-4 h-1 w-9 shrink-0 rounded-full bg-line lg:hidden" aria-hidden />

                <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col gap-4 lg:gap-5">
                    <div className="flex shrink-0 items-center justify-between">
                        <h2 id={titleId} className="font-display text-[17px] font-extrabold text-ink lg:text-[19px]">
                            {isEdit ? "Modifier la corvée" : "Nouvelle corvée"}
                        </h2>
                        <button type="button" onClick={onClose} aria-label="Fermer" className="cursor-pointer text-ink-faint hover:text-ink">
                            <X size={18} aria-hidden />
                        </button>
                    </div>

                    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1 lg:gap-5">

                    <Field label="Nom">
                        <input
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            maxLength={NAME_MAX}
                            placeholder="Ex. Sortir les poubelles"
                            aria-label="Nom"
                            className="w-full rounded-[10px] border border-line bg-surface px-3.5 py-3 text-[14.5px] text-ink-strong outline-none placeholder:text-placeholder focus:border-brand"
                        />
                    </Field>

                    <Field label="Assigné à">
                        <div role="radiogroup" aria-label="Assigné à" className="flex flex-wrap gap-2">
                            {members.map((member) => {
                                const active = member.id === assignedToId;
                                return (
                                    <button
                                        key={member.id}
                                        type="button"
                                        role="radio"
                                        aria-checked={active}
                                        onClick={() => setAssignedToId(member.id)}
                                        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-[13px] font-semibold text-ink-strong
                                            ${active ? "border-brand bg-brand-pale" : "border-line bg-white hover:border-ink"}`}
                                    >
                                        <span
                                            aria-hidden
                                            className={`flex size-6.5 items-center justify-center rounded-full font-display text-xs font-extrabold
                                                ${active ? "bg-brand text-white" : "bg-skeleton text-ink-muted"}`}
                                        >
                                            {member.firstName.charAt(0).toUpperCase()}
                                        </span>
                                        {member.firstName}
                                    </button>
                                );
                            })}
                        </div>
                    </Field>

                    <Field label="Date">
                        <div className="relative">
                            <button
                                type="button"
                                onClick={openDatePicker}
                                className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] border border-line bg-surface px-3.5 py-3 text-left text-[14.5px] text-ink-strong"
                            >
                                <Calendar size={16} strokeWidth={2.25} className="text-ink-faint" aria-hidden />
                                {date ? (
                                    <>
                                        <span className="hidden lg:inline">{capitalize(format(date, "EEEE d MMMM yyyy", { locale: fr }))}</span>
                                        <span className="lg:hidden">{capitalize(format(date, "EEE d MMM yyyy", { locale: fr }))}</span>
                                    </>
                                ) : (
                                    <span className="text-placeholder">Choisir une date</span>
                                )}
                            </button>
                            <input
                                ref={dateRef}
                                type="date"
                                value={dueDate}
                                onChange={(event) => setDueDate(event.target.value)}
                                aria-label="Date"
                                tabIndex={-1}
                                className="pointer-events-none absolute inset-0 opacity-0"
                            />
                        </div>
                    </Field>

                    <Field label="Tags">
                        <div className="flex flex-wrap gap-2">
                            {tagOptions.map((tag) => (
                                <TagToggle key={tag} selected={tags.includes(tag)} onToggle={() => toggleTag(tag)}>
                                    {tag}
                                </TagToggle>
                            ))}
                        </div>
                    </Field>

                    <Field label="Statut">
                        <div role="radiogroup" aria-label="Statut" className="flex gap-1 rounded-xl bg-surface-muted p-1">
                            {CHORE_STATUSES.map((value) => {
                                const active = value === status;
                                return (
                                    <button
                                        key={value}
                                        type="button"
                                        role="radio"
                                        aria-checked={active}
                                        disabled={!canChangeStatus}
                                        onClick={() => setStatus(value)}
                                        className={`h-9 flex-1 cursor-pointer rounded-[9px] text-[13px] font-semibold disabled:cursor-not-allowed
                                            ${active ? "bg-white text-ink shadow-[0_1px_1.5px_rgba(0,0,0,0.08)]" : "text-ink-soft"}`}
                                    >
                                        {STATUS_LABEL[value]}
                                    </button>
                                );
                            })}
                        </div>
                        {!canChangeStatus && (
                            <p className="text-xs text-ink-faint">Seuls la personne assignée et les admins peuvent changer le statut.</p>
                        )}
                    </Field>

                    <Field label="Liste de courses liée" hint="facultatif">
                        <div ref={listRef} className="relative">
                            {selectedList ? (
                                <div className="flex min-h-13 items-center gap-2.5 rounded-xl border border-line-soft bg-white py-2 pl-2.5 pr-1.5">
                                    <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] bg-success-tint font-display text-[13px] font-extrabold text-success-dark">
                                        {selectedList.name.charAt(0).toUpperCase()}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-[13.5px] font-semibold text-ink-strong">{selectedList.name}</span>
                                        {itemCounts[selectedList.id] !== undefined && (
                                            <span className="block truncate text-xs text-ink-soft">
                                                {itemCounts[selectedList.id]} article{itemCounts[selectedList.id] > 1 ? "s" : ""}
                                            </span>
                                        )}
                                    </span>
                                    <button
                                        type="button"
                                        disabled={listLocked}
                                        onClick={() => setPickingList(true)}
                                        className="h-8 cursor-pointer rounded-lg px-2.5 text-[13px] font-bold text-brand disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Changer
                                    </button>
                                    <button
                                        type="button"
                                        disabled={listLocked}
                                        aria-label="Délier la liste"
                                        onClick={() => setShoppingListId(null)}
                                        className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-ink-subtle disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <X size={16} aria-hidden />
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setPickingList(true)}
                                    className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong bg-surface text-[13.5px] font-semibold text-ink-muted hover:border-ink-faint"
                                >
                                    <Link size={16} strokeWidth={2.25} aria-hidden />
                                    Lier une liste de courses
                                </button>
                            )}

                            {pickingList && (
                                <div role="listbox" aria-label="Listes de courses" className="absolute inset-x-0 z-10 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-line bg-white p-1.5 shadow-lg">
                                    {availableLists.length === 0 ? (
                                        <p className="px-2 py-3 text-sm text-ink-soft">Aucune liste disponible.</p>
                                    ) : (
                                        availableLists.map((list) => (
                                            <button
                                                key={list.id}
                                                type="button"
                                                role="option"
                                                aria-selected={list.id === shoppingListId}
                                                onClick={() => {
                                                    setShoppingListId(list.id);
                                                    setPickingList(false);
                                                }}
                                                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm font-semibold text-ink
                                                    ${list.id === shoppingListId ? "bg-brand-pale" : "hover:bg-surface"}`}
                                            >
                                                <span className="flex size-7 items-center justify-center rounded-lg bg-success-tint font-display text-xs font-extrabold text-success-dark">
                                                    {list.name.charAt(0).toUpperCase()}
                                                </span>
                                                {list.name}
                                            </button>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                    </Field>

                    <div className="flex flex-col gap-3 rounded-xl border border-line-soft bg-surface p-3.5">
                        <div className="flex items-center justify-between">
                            <span id={`${titleId}-reminder`}>
                                <span className="block text-[13.5px] font-semibold text-ink">Rappel</span>
                                <span className="hidden text-[12.5px] text-ink-soft lg:block">Notifier la personne assignée</span>
                            </span>
                            <Switch checked={reminderOn} onChange={setReminderOn} aria-labelledby={`${titleId}-reminder`} />
                        </div>
                        <div className={`flex flex-col gap-3 ${reminderOn ? "" : "opacity-50"}`} inert={!reminderOn}>
                            <div role="group" aria-label="Quand envoyer le rappel" className="flex flex-wrap gap-2">
                                {REMINDER_OFFSETS.map((option) => (
                                    <TagToggle
                                        key={option.minutes}
                                        selected={notifyBefore === option.minutes}
                                        onToggle={() => setNotifyBefore(option.minutes)}
                                    >
                                        {option.label}
                                    </TagToggle>
                                ))}
                            </div>
                            <label className="flex items-center justify-between gap-3 text-[13px] font-semibold text-ink">
                                <span className="flex items-center gap-2">
                                    <Bell size={15} strokeWidth={2.25} className="text-ink-faint" aria-hidden />
                                    Heure
                                </span>
                                <input
                                    type="time"
                                    value={time}
                                    onChange={(event) => setTime(event.target.value)}
                                    className="h-10 rounded-[10px] border border-line bg-white px-3 text-[14px] font-medium text-ink-strong"
                                />
                            </label>
                        </div>
                    </div>

                    </div>

                    {error && <p role="alert" className="shrink-0 text-sm text-danger">{error}</p>}

                    <div className="hidden shrink-0 items-center gap-2.5 border-t border-line-soft pt-4 lg:flex">
                        {isEdit && canDelete && (
                            <button type="button" onClick={() => onDelete(chore)} className="cursor-pointer text-[13.5px] font-bold text-danger hover:text-danger-dark">
                                Supprimer
                            </button>
                        )}
                        <div className="ml-auto flex gap-2.5">
                            <Button type="button" variant="secondary" size="form" onClick={onClose}>
                                Annuler
                            </Button>
                            <Button type="submit" size="form" loading={saving}>
                                {isEdit ? "Enregistrer" : "Créer la corvée"}
                            </Button>
                        </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-center gap-4 border-t border-line-soft pt-4 lg:hidden">
                        <Button type="submit" size="form" fullWidth loading={saving}>
                            {isEdit ? "Enregistrer" : "Créer la corvée"}
                        </Button>
                        {isEdit && canDelete && (
                            <button type="button" onClick={() => onDelete(chore)} className="cursor-pointer text-[13.5px] font-bold text-danger">
                                Supprimer la corvée
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
}
