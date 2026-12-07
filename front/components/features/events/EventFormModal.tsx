"use client";

import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { addHours, format, parseISO } from "date-fns";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { frenchError } from "@/lib/errors";
import type { CalendarEvent, CreateEventInput } from "@/types/event-types";
import type { Member } from "@/types/household-types";

const NAME_MAX = 100;
const DESCRIPTION_MAX = 1000;

const FIELD =
    "w-full rounded-[10px] border border-line bg-surface px-3.5 py-3 text-[14.5px] text-ink-strong outline-none placeholder:text-placeholder focus:border-brand";

type EventFormModalProps = {
    event: CalendarEvent | null;
    defaultDay: Date;
    members: Member[];
    currentUserId: string;
    canDelete: boolean;
    onClose: () => void;
    onSubmit: (input: CreateEventInput) => Promise<void>;
    onDelete: (event: CalendarEvent) => void;
};

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-2">
            {htmlFor ? (
                <label htmlFor={htmlFor} className="text-[13px] font-semibold text-ink">
                    {label}
                </label>
            ) : (
                <p className="text-[13px] font-semibold text-ink">{label}</p>
            )}
            {children}
        </div>
    );
}

function defaultStart(day: Date, now: Date = new Date()): Date {
    const start = new Date(day);
    const sameDay = start.toDateString() === now.toDateString();
    start.setHours(sameDay ? Math.min(now.getHours() + 1, 23) : 9, 0, 0, 0);
    return start;
}

const toDay = (date: Date) => format(date, "yyyy-MM-dd");
const toTime = (date: Date) => format(date, "HH:mm");
const combine = (day: string, time: string) => new Date(`${day}T${time}:00`);

export function EventFormModal({ event, defaultDay, members, currentUserId, canDelete, onClose, onSubmit, onDelete }: EventFormModalProps) {
    const isEdit = event !== null;
    const id = useId();

    const initialStart = event ? parseISO(event.startDate) : defaultStart(defaultDay);
    const initialEnd = event ? parseISO(event.endDate) : addHours(initialStart, 1);

    const [name, setName] = useState(event?.name ?? "");
    const [assignedToId, setAssignedToId] = useState(event?.assignedToId ?? currentUserId);
    const [startDay, setStartDay] = useState(toDay(initialStart));
    const [startTime, setStartTime] = useState(toTime(initialStart));
    const [endDay, setEndDay] = useState(toDay(initialEnd));
    const [endTime, setEndTime] = useState(toTime(initialEnd));
    const [description, setDescription] = useState(event?.description ?? "");
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const onKey = (keyEvent: KeyboardEvent) => {
            if (keyEvent.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [onClose]);

    const changeStartDay = (value: string) => {
        if (endDay < value || endDay === startDay) setEndDay(value);
        setStartDay(value);
    };

    const handleSubmit = async (formEvent: FormEvent) => {
        formEvent.preventDefault();

        const trimmed = name.trim();
        if (!trimmed) return setError("Donnez un nom à l’événement.");
        if (!startDay || !startTime || !endDay || !endTime) return setError("Choisissez le début et la fin.");

        const start = combine(startDay, startTime);
        const end = combine(endDay, endTime);
        if (end < start) return setError("La fin doit être après le début.");

        setError(null);
        setSaving(true);
        try {
            await onSubmit({
                name: trimmed,
                description: description.trim(),
                assignedToId,
                startDate: start.toISOString(),
                endDate: end.toISOString(),
            });
        } catch (err) {
            setError(frenchError(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 lg:items-center lg:p-4" onClick={onClose}>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={`${id}-title`}
                onClick={(clickEvent) => clickEvent.stopPropagation()}
                className="flex max-h-[92dvh] w-full flex-col overflow-y-auto rounded-t-3xl bg-white px-5 pb-6 pt-3.5
                    shadow-[0_20px_60px_-20px_rgba(0,0,0,0.35)] lg:max-h-[90dvh] lg:w-120 lg:rounded-3xl lg:p-8"
            >
                <span className="mx-auto mb-4 h-1 w-9 shrink-0 rounded-full bg-line lg:hidden" aria-hidden />

                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 lg:gap-5">
                    <div className="flex items-center justify-between">
                        <h2 id={`${id}-title`} className="font-display text-[17px] font-extrabold text-ink lg:text-[19px]">
                            {isEdit ? "Modifier l’événement" : "Nouvel événement"}
                        </h2>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Fermer"
                            className="cursor-pointer text-ink-faint hover:text-ink"
                        >
                            <X size={18} aria-hidden />
                        </button>
                    </div>

                    <Field label="Nom" htmlFor={`${id}-name`}>
                        <input
                            id={`${id}-name`}
                            value={name}
                            onChange={(changeEvent) => setName(changeEvent.target.value)}
                            maxLength={NAME_MAX}
                            placeholder="Ex. RDV pédiatre"
                            className={FIELD}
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

                    <fieldset className="flex flex-col gap-2">
                        <legend className="mb-2 text-[13px] font-semibold text-ink">Début</legend>
                        <div className="grid grid-cols-[1fr_auto] gap-2">
                            <input
                                type="date"
                                aria-label="Jour de début"
                                value={startDay}
                                onChange={(e) => changeStartDay(e.target.value)}
                                className={FIELD}
                            />
                            <input
                                type="time"
                                aria-label="Heure de début"
                                value={startTime}
                                onChange={(e) => setStartTime(e.target.value)}
                                className={`${FIELD} w-32`}
                            />
                        </div>
                    </fieldset>

                    <fieldset className="flex flex-col gap-2">
                        <legend className="mb-2 text-[13px] font-semibold text-ink">Fin</legend>
                        <div className="grid grid-cols-[1fr_auto] gap-2">
                            <input
                                type="date"
                                aria-label="Jour de fin"
                                value={endDay}
                                min={startDay}
                                onChange={(e) => setEndDay(e.target.value)}
                                className={FIELD}
                            />
                            <input
                                type="time"
                                aria-label="Heure de fin"
                                value={endTime}
                                onChange={(e) => setEndTime(e.target.value)}
                                className={`${FIELD} w-32`}
                            />
                        </div>
                    </fieldset>

                    <Field label="Description" htmlFor={`${id}-description`}>
                        <textarea
                            id={`${id}-description`}
                            value={description}
                            onChange={(changeEvent) => setDescription(changeEvent.target.value)}
                            maxLength={DESCRIPTION_MAX}
                            rows={3}
                            placeholder="Facultatif"
                            className={`${FIELD} resize-none`}
                        />
                    </Field>

                    {error && (
                        <p role="alert" className="text-sm text-danger">
                            {error}
                        </p>
                    )}

                    <div className="hidden items-center gap-2.5 lg:flex">
                        {isEdit && canDelete && (
                            <button
                                type="button"
                                onClick={() => onDelete(event)}
                                className="cursor-pointer text-[13.5px] font-bold text-danger hover:text-danger-dark"
                            >
                                Supprimer
                            </button>
                        )}
                        <div className="ml-auto flex gap-2.5">
                            <Button type="button" variant="secondary" size="form" onClick={onClose}>
                                Annuler
                            </Button>
                            <Button type="submit" size="form" loading={saving}>
                                {isEdit ? "Enregistrer" : "Créer l’événement"}
                            </Button>
                        </div>
                    </div>

                    <div className="flex flex-col items-center gap-4 lg:hidden">
                        <Button type="submit" size="form" fullWidth loading={saving}>
                            {isEdit ? "Enregistrer" : "Créer l’événement"}
                        </Button>
                        {isEdit && canDelete && (
                            <button
                                type="button"
                                onClick={() => onDelete(event)}
                                className="cursor-pointer text-[13.5px] font-bold text-danger"
                            >
                                Supprimer l’événement
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
}
