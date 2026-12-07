"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useHousehold } from "@/hooks/useHousehold";
import { useRole } from "@/hooks/useRole";
import {
  listReminders,
  createReminder,
  updateReminder,
  deleteReminder,
  type UpdateReminderInput,
} from "@/lib/api/reminders.api";
import { listMembers } from "@/lib/api/households.api";
import type { Reminder, ReminderRecurrence } from "@/types/reminder-types";
import type { HouseholdMember } from "@/types/household-types";
import { ApiError, frenchError } from "@/lib/errors";

const ACCENT = "#c1622a";

const RECURRENCES: { value: ReminderRecurrence; label: string }[] = [
  { value: "none", label: "Une fois" },
  { value: "daily", label: "Chaque jour" },
  { value: "weekly", label: "Chaque semaine" },
  { value: "monthly", label: "Chaque mois" },
  { value: "yearly", label: "Chaque année" },
];
const recurrenceLabel = (r: ReminderRecurrence) => RECURRENCES.find((x) => x.value === r)?.label ?? r;

// « Prévenir » : délai en minutes avant l'échéance.
const NOTICES: { key: string; minutes: number; label: string }[] = [
  { key: "at", minutes: 0, label: "À l'heure" },
  { key: "m15", minutes: 15, label: "15 min avant" },
  { key: "h1", minutes: 60, label: "1 h avant" },
  { key: "eve", minutes: 1440, label: "La veille" },
];
const UNITS = [
  { value: "min", minutes: 1, one: "minute", many: "minutes" },
  { value: "h", minutes: 60, one: "heure", many: "heures" },
  { value: "j", minutes: 1440, one: "jour", many: "jours" },
  { value: "sem", minutes: 10080, one: "semaine", many: "semaines" },
] as const;
type Unit = (typeof UNITS)[number]["value"];
const NOTICE_MAX = 4 * 10080;

function noticeLabel(minutes: number) {
  const preset = NOTICES.find((n) => n.minutes === minutes);
  if (preset) return preset.label;
  const unit = [...UNITS].reverse().find((u) => minutes % u.minutes === 0) ?? UNITS[0];
  const n = minutes / unit.minutes;
  return `${n} ${n > 1 ? unit.many : unit.one} avant`;
}

const ALL = "__all__";
const SEVERAL = "__several__";

const pad = (n: number) => String(n).padStart(2, "0");
const dateInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const timeInput = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const dayKey = (d: Date) => dateInput(d);

function dayTitle(date: Date) {
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  if (dayKey(date) === dayKey(today)) return "Aujourd'hui";
  const short = date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" });
  if (dayKey(date) === dayKey(tomorrow)) return `Demain · ${short}`;
  const long = date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const withYear = date.getFullYear() !== today.getFullYear() ? `${long} ${date.getFullYear()}` : long;
  return withYear.charAt(0).toUpperCase() + withYear.slice(1);
}

// Les erreurs 400 du back sont déjà rédigées en français (date passée, destinataire…).
function reminderError(err: unknown) {
  if (err instanceof ApiError && err.status === 400 && !err.errors) return err.message;
  return frenchError(err);
}

type FieldErrors = { title?: string; when?: string; notice?: string };

type Form = {
  title: string;
  forWho: string; // ALL, SEVERAL ou l'id d'un membre
  date: string;
  time: string;
  recurrence: ReminderRecurrence;
  notice: string; // clé de NOTICES ou "custom"
  customN: string;
  customUnit: Unit;
};

function RepeatIcon() {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11V9a3 3 0 0 1 3-3h15" />
      <path d="M7 22l-4-4 4-4" />
      <path d="M21 13v2a3 3 0 0 1-3 3H3" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-[8px] border-[1.5px] px-3 py-[7px] text-[12.5px] font-semibold ${
        on ? "border-[#c1622a] bg-[#fbeee6] text-[#a4511f]" : "border-[#e6e2da] bg-white text-[#5c5748]"
      }`}
    >
      {children}
    </button>
  );
}

const field =
  "h-11 rounded-[10px] border-[1.5px] border-[#e6e2da] bg-[#faf9f6] px-2.5 text-[14px] text-[#25291f] outline-none focus:border-[#c1622a]";
const label = "text-[13px] font-semibold text-[#25291f]";

export default function RappelsPage() {
  const user = useAuth();
  const household = useHousehold();
  const { isAdmin, isGuest } = useRole();

  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [members, setMembers] = useState<HouseholdMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState<"all" | "once" | "rec">("all");
  const [memberFilter, setMemberFilter] = useState<string[]>([]);
  const [memberMenu, setMemberMenu] = useState(false);
  const [showSent, setShowSent] = useState(false);

  const [modal, setModal] = useState<null | "create" | Reminder>(null);
  const [confirming, setConfirming] = useState(false);
  const [form, setForm] = useState<Form | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const load = useCallback(async () => {
    try {
      const [allReminders, allMembers] = await Promise.all([
        listReminders(household.id),
        listMembers(household.id),
      ]);
      setReminders(allReminders);
      // Un invité ne peut pas recevoir de rappel.
      setMembers(allMembers.filter((m) => m.status === "active" && m.role !== "guest"));
      setError(null);
    } catch (err) {
      setError(frenchError(err));
    } finally {
      setLoading(false);
    }
  }, [household.id]);

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, [load]);

  const memberIds = useMemo(() => members.map((m) => m.userId), [members]);
  const firstName = useCallback(
    (userId: string) => members.find((m) => m.userId === userId)?.firstName ?? "Ancien membre",
    [members],
  );
  const isWholeHousehold = useCallback(
    (r: Reminder) => memberIds.length > 1 && memberIds.every((id) => r.recipientIds.includes(id)),
    [memberIds],
  );
  const forLabel = useCallback(
    (r: Reminder) => (isWholeHousehold(r) ? "Tout le foyer" : r.recipientIds.map(firstName).join(", ")),
    [isWholeHousehold, firstName],
  );

  const canManage = (r: Reminder) => !isGuest && (isAdmin || r.createdById === user.id);

  const byMember = useCallback(
    (r: Reminder) => memberFilter.length === 0 || r.recipientIds.some((id) => memberFilter.includes(id)),
    [memberFilter],
  );
  const byType = useCallback(
    (r: Reminder, type = typeFilter) =>
      type === "all" || (type === "once" ? r.recurrence === "none" : r.recurrence !== "none"),
    [typeFilter],
  );

  const pending = useMemo(() => reminders.filter((r) => !r.isCompleted), [reminders]);
  const sent = useMemo(
    () =>
      reminders
        .filter((r) => r.isCompleted && byMember(r) && byType(r))
        .sort((a, b) => b.remindAt.localeCompare(a.remindAt)),
    [reminders, byMember, byType],
  );
  const visible = useMemo(
    () =>
      pending.filter((r) => byMember(r) && byType(r)).sort((a, b) => a.remindAt.localeCompare(b.remindAt)),
    [pending, byMember, byType],
  );
  const groups = useMemo(() => {
    const map = new Map<string, Reminder[]>();
    for (const r of visible) {
      const key = dayKey(new Date(r.remindAt));
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(r);
    }
    return [...map.values()];
  }, [visible]);

  const activeCount = pending.filter((r) => !r.isPaused).length;
  const pausedCount = pending.length - activeCount;
  const subtitle = `${activeCount} rappel${activeCount > 1 ? "s" : ""} actif${activeCount > 1 ? "s" : ""} · ${pausedCount} en pause`;

  const typeTabs = [
    { key: "all" as const, label: "Tous" },
    { key: "once" as const, label: "Ponctuels" },
    { key: "rec" as const, label: "Récurrents" },
  ].map((t) => ({ ...t, count: pending.filter((r) => byMember(r) && byType(r, t.key)).length }));

  const memberLabel =
    memberFilter.length === 0 ? "Tout le foyer" : memberFilter.map(firstName).join(", ");

  // --- Formulaire ---

  function openCreate() {
    const start = new Date(Date.now() + 60 * 60 * 1000);
    start.setMinutes(0, 0, 0);
    setForm({
      title: "",
      forWho: user.id,
      date: dateInput(start),
      time: timeInput(start),
      recurrence: "none",
      notice: "at",
      customN: "3",
      customUnit: "h",
    });
    setFormError(null);
    setFieldErrors({});
    setConfirming(false);
    setModal("create");
  }

  function openEdit(r: Reminder) {
    if (!canManage(r)) return;
    const at = new Date(r.remindAt);
    const preset = NOTICES.find((n) => n.minutes === r.notifyBeforeMinutes);
    const unit = [...UNITS].reverse().find((u) => r.notifyBeforeMinutes % u.minutes === 0) ?? UNITS[0];
    const forWho = isWholeHousehold(r)
      ? ALL
      : r.recipientIds.length === 1
        ? r.recipientIds[0]
        : SEVERAL;
    setForm({
      title: r.title,
      forWho,
      date: dateInput(at),
      time: timeInput(at),
      recurrence: r.recurrence,
      notice: preset ? preset.key : "custom",
      customN: preset ? "3" : String(r.notifyBeforeMinutes / unit.minutes),
      customUnit: preset ? "h" : unit.value,
    });
    setFormError(null);
    setFieldErrors({});
    setConfirming(false);
    setModal(r);
  }

  const editing = modal !== null && modal !== "create" ? modal : null;

  function closeModal() {
    setModal(null);
    setConfirming(false);
  }

  function noticeMinutes(f: Form): number | null {
    if (f.notice !== "custom") return NOTICES.find((n) => n.key === f.notice)?.minutes ?? 0;
    const n = Number.parseInt(f.customN, 10);
    const unit = UNITS.find((u) => u.value === f.customUnit)!;
    if (!Number.isFinite(n) || n < 1) return null;
    return n * unit.minutes;
  }

  function recipientsOf(f: Form): string[] {
    if (f.forWho === ALL) return memberIds;
    if (f.forWho === SEVERAL) return editing ? editing.recipientIds : [user.id];
    return [f.forWho];
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    const title = form.title.trim();
    const when = new Date(`${form.date}T${form.time}`);
    const notice = noticeMinutes(form);

    const dateChanged = !editing || new Date(editing.remindAt).getTime() !== when.getTime();
    const errors: FieldErrors = {};
    if (!title) errors.title = "Donnez un titre au rappel.";
    if (Number.isNaN(when.getTime())) errors.when = "Choisissez une date et une heure.";
    else if (dateChanged && when.getTime() <= Date.now()) errors.when = "Choisissez une date qui n’est pas encore passée.";
    if (notice === null) errors.notice = "Indiquez combien de temps avant prévenir.";
    else if (notice > NOTICE_MAX) errors.notice = "On peut prévenir au plus 4 semaines avant.";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0 || notice === null) return;

    const recipientIds = recipientsOf(form);
    setBusy("submit");
    setFormError(null);
    try {
      if (!editing) {
        await createReminder(household.id, {
          title,
          remindAt: when.toISOString(),
          recurrence: form.recurrence,
          recipientIds,
          notifyBeforeMinutes: notice,
        });
      } else {
        // On n'envoie que ce qui a changé : renvoyer une date passée serait refusé.
        const changes: UpdateReminderInput = {};
        if (title !== editing.title) changes.title = title;
        if (dateChanged) changes.remindAt = when.toISOString();
        if (form.recurrence !== editing.recurrence) changes.recurrence = form.recurrence;
        if (notice !== editing.notifyBeforeMinutes) changes.notifyBeforeMinutes = notice;
        const sameRecipients =
          recipientIds.length === editing.recipientIds.length &&
          recipientIds.every((id) => editing.recipientIds.includes(id));
        if (!sameRecipients) changes.recipientIds = recipientIds;
        if (Object.keys(changes).length > 0) await updateReminder(household.id, editing.id, changes);
      }
      await load();
      closeModal();
    } catch (err) {
      setFormError(reminderError(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete() {
    if (!editing) return;
    setBusy("delete");
    try {
      await deleteReminder(household.id, editing.id);
      await load();
      closeModal();
    } catch (err) {
      setFormError(frenchError(err));
      setConfirming(false);
    } finally {
      setBusy(null);
    }
  }

  async function togglePause(r: Reminder) {
    setBusy(r.id);
    setError(null);
    try {
      await updateReminder(household.id, r.id, { isPaused: !r.isPaused });
      await load();
    } catch (err) {
      setError(reminderError(err));
    } finally {
      setBusy(null);
    }
  }

  // --- Affichage ---

  function renderRow(r: Reminder, index: number) {
    const manageable = canManage(r);
    const at = new Date(r.remindAt);
    const time = timeInput(at);
    const done = r.isCompleted;
    const content = (
      <>
        <span className="flex w-[58px] shrink-0 flex-col items-center rounded-[12px] bg-[#fbeee6] py-1.5">
          <span className="font-display text-[15px] font-extrabold tabular-nums text-[#a4511f]">{time}</span>
          {done && (
            <span className="text-[10.5px] font-semibold text-[#8a8577]">
              {at.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
            </span>
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
          <span className="truncate text-[15px] font-semibold text-[#25291f]">{r.title}</span>
          <span className="flex flex-wrap items-center gap-2 text-[12.5px] text-[#6b6459]">
            <span className="flex items-center gap-[5px]">
              <RepeatIcon />
              {recurrenceLabel(r.recurrence)}
            </span>
            <span className="text-[#c9c4ba]" aria-hidden="true">·</span>
            <span className="flex items-center gap-[5px]">
              <BellIcon />
              {noticeLabel(r.notifyBeforeMinutes)}
            </span>
            <span className="text-[#c9c4ba] sm:hidden" aria-hidden="true">·</span>
            <span className="sm:hidden">pour {forLabel(r)}</span>
            {r.isPaused && !done && (
              <span className="rounded-[6px] bg-[#f1eee8] px-[7px] py-0.5 text-[11.5px] font-bold text-[#5c5748]">
                En pause
              </span>
            )}
            {done && (
              <span className="rounded-[6px] bg-[#f1eee8] px-[7px] py-0.5 text-[11.5px] font-bold text-[#5c5748]">
                Passé
              </span>
            )}
          </span>
        </span>
        <span className="hidden w-[150px] shrink-0 truncate text-right text-[13px] font-semibold text-[#25291f] sm:block">
          {forLabel(r)}
        </span>
      </>
    );

    return (
      <li
        key={r.id}
        className={`flex items-center gap-4 py-3.5 ${index > 0 ? "border-t border-[#ece8e0]" : ""} ${
          r.isPaused || done ? "opacity-55" : ""
        }`}
      >
        {manageable ? (
          <button
            type="button"
            onClick={() => openEdit(r)}
            className="flex min-w-0 flex-1 items-center gap-4 text-left"
            aria-label={`Modifier le rappel « ${r.title} »`}
          >
            {content}
          </button>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-4">{content}</div>
        )}
        {manageable && !done && (
          <button
            type="button"
            role="switch"
            aria-checked={!r.isPaused}
            aria-label={r.isPaused ? `Réactiver « ${r.title} »` : `Mettre en pause « ${r.title} »`}
            disabled={busy === r.id}
            onClick={() => togglePause(r)}
            className="flex h-11 w-11 shrink-0 items-center justify-center disabled:opacity-50"
          >
            <span
              className="relative block h-6 w-10 rounded-full transition-colors"
              style={{ background: r.isPaused ? "#d8d3c8" : ACCENT }}
            >
              <span
                className="absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow transition-[left]"
                style={{ left: r.isPaused ? 3 : 19 }}
              />
            </span>
          </button>
        )}
      </li>
    );
  }

  if (loading) {
    return <p className="px-5 py-12 text-[14px] text-[#8a8577]">Chargement…</p>;
  }

  return (
    <div className="min-h-screen bg-[#faf9f6]">
      <main className="mx-auto flex w-full max-w-[960px] flex-col gap-6 px-4 pb-16 pt-7 sm:px-10 sm:pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-[22px] font-extrabold text-[#25291f] sm:text-[26px]">Rappels</h1>
            <span className="text-[14px] text-[#6b6459]">{subtitle}</span>
          </div>
          {!isGuest && (
            <button
              type="button"
              onClick={openCreate}
              className="rounded-[12px] bg-[#c1622a] px-5 py-3 text-[14px] font-bold text-white hover:bg-[#93481a]"
            >
              + Nouveau rappel
            </button>
          )}
        </div>

        {error && (
          <p role="alert" className="rounded-[12px] border border-[#f0d9d9] bg-white px-4 py-3 text-[13px] text-[#b23a3a]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1 rounded-[12px] bg-[#efece6] p-1" role="tablist" aria-label="Type de rappel">
            {typeTabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={typeFilter === t.key}
                onClick={() => setTypeFilter(t.key)}
                className={`flex h-8 items-center gap-1.5 rounded-[9px] px-3.5 text-[13px] font-semibold ${
                  typeFilter === t.key ? "bg-white text-[#25291f] shadow-sm" : "text-[#6b6459]"
                }`}
              >
                {t.label}
                <span className="text-[11.5px] font-bold text-[#8a8577]">{t.count}</span>
              </button>
            ))}
          </div>
          <span className="hidden h-[22px] w-px bg-[#e6e2da] sm:block" aria-hidden="true" />
          <div className="relative">
            <button
              type="button"
              onClick={() => setMemberMenu((v) => !v)}
              aria-expanded={memberMenu}
              className={`flex h-9 items-center gap-2 rounded-full border-[1.5px] bg-white px-3 text-[13px] font-semibold text-[#25291f] ${
                memberFilter.length ? "border-[#c1622a]" : "border-[#e6e2da]"
              }`}
            >
              <span className="text-[#6b6459]">Pour</span>
              <span className="max-w-[220px] truncate">{memberLabel}</span>
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            {memberMenu && (
              <>
                <button
                  type="button"
                  aria-label="Fermer le filtre"
                  className="fixed inset-0 z-10 cursor-default"
                  onClick={() => setMemberMenu(false)}
                />
                <div className="absolute left-0 top-11 z-20 flex w-[260px] flex-col rounded-[16px] bg-white p-2 shadow-[0_16px_40px_-12px_rgba(0,0,0,.25),0_0_0_1px_#ece8e0]">
                  <div className="flex items-center justify-between px-2 pb-2 pt-1.5">
                    <span className="text-[12px] font-bold uppercase tracking-[.04em] text-[#6b6459]">Pour</span>
                    <button
                      type="button"
                      onClick={() => setMemberFilter([])}
                      className="text-[12.5px] font-bold text-[#a4511f]"
                    >
                      Tout le foyer
                    </button>
                  </div>
                  {members.map((m) => {
                    const on = memberFilter.includes(m.userId);
                    const count = pending.filter((r) => r.recipientIds.includes(m.userId)).length;
                    return (
                      <label
                        key={m.userId}
                        className="flex h-10 cursor-pointer items-center gap-2.5 rounded-[10px] px-2 text-[14px] text-[#25291f] hover:bg-[#faf9f6]"
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() =>
                            setMemberFilter((f) => (on ? f.filter((x) => x !== m.userId) : [...f, m.userId]))
                          }
                          className="h-[18px] w-[18px] accent-[#c1622a]"
                        />
                        <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-[#f1eee8] font-display text-[11px] font-extrabold text-[#5c5748]">
                          {m.firstName.charAt(0).toUpperCase()}
                        </span>
                        <span className="flex-1 font-semibold">{m.userId === user.id ? `${m.firstName} (vous)` : m.firstName}</span>
                        <span className="text-[12px] text-[#6b6459]">
                          {count ? `${count} rappel${count > 1 ? "s" : ""}` : ""}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {pending.length === 0 && sent.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-[20px] bg-white px-5 py-12 text-center">
            <span className="font-display text-[16px] font-extrabold text-[#25291f]">Aucun rappel pour le moment</span>
            <span className="max-w-[340px] text-[13.5px] text-[#6b6459]">
              Loyer, poubelles, rendez-vous : créez un rappel et choisissez qui prévenir.
            </span>
            {!isGuest && (
              <button
                type="button"
                onClick={openCreate}
                className="mt-2 rounded-[12px] bg-[#c1622a] px-5 py-3 text-[14px] font-bold text-white hover:bg-[#93481a]"
              >
                Créer un rappel
              </button>
            )}
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-[20px] bg-white px-5 py-12 text-center">
            <span className="font-display text-[16px] font-extrabold text-[#25291f]">Aucun rappel pour ce filtre</span>
            <span className="text-[13.5px] text-[#6b6459]">Essayez un autre type ou d&apos;autres membres.</span>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {groups.map((rows) => (
              <section key={rows[0].id} className="flex flex-col gap-2">
                <h2 className="pl-1 text-[12.5px] font-bold uppercase tracking-[.04em] text-[#6b6459]">
                  {dayTitle(new Date(rows[0].remindAt))}
                </h2>
                <ul className="flex flex-col rounded-[18px] bg-white px-4 py-1 sm:px-5">{rows.map(renderRow)}</ul>
              </section>
            ))}
          </div>
        )}

        {sent.length > 0 && (
          <section className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setShowSent((v) => !v)}
              aria-expanded={showSent}
              className="self-start pl-1 text-[12.5px] font-bold uppercase tracking-[.04em] text-[#6b6459]"
            >
              Passés · {sent.length} {showSent ? "▴" : "▾"}
            </button>
            {showSent && (
              <ul className="flex flex-col rounded-[18px] bg-white px-4 py-1 sm:px-5">{sent.map(renderRow)}</ul>
            )}
          </section>
        )}
      </main>

      {modal && form && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          <button
            type="button"
            aria-label="Fermer"
            className="absolute inset-0 cursor-default bg-[rgba(32,36,27,.4)]"
            onClick={closeModal}
          />
          {confirming && editing ? (
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="reminder-delete-title"
              className="relative flex w-full max-w-[400px] flex-col items-center gap-3 rounded-[24px] bg-white p-7 text-center shadow-xl"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fbe9e9] text-[#b23a3a]" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                </svg>
              </span>
              <h2 id="reminder-delete-title" className="font-display text-[18px] font-extrabold text-[#25291f]">
                Tu veux vraiment supprimer ?
              </h2>
              <p className="text-[13.5px] text-[#6b6459]">
                « {editing.title} » ne sera plus envoyé. Cette action est irréversible.
              </p>
              <div className="mt-2 flex w-full gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="flex-1 rounded-[12px] border-[1.5px] border-[#e6e2da] bg-white py-3 text-[14px] font-bold text-[#25291f]"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={busy === "delete"}
                  onClick={handleDelete}
                  className="flex-1 rounded-[12px] bg-[#b23a3a] py-3 text-[14px] font-bold text-white disabled:opacity-50"
                >
                  {busy === "delete" ? "…" : "Supprimer"}
                </button>
              </div>
            </div>
          ) : (
            <form
              role="dialog"
              aria-modal="true"
              aria-labelledby="reminder-modal-title"
              onSubmit={handleSubmit}
              className="relative flex max-h-[92vh] w-full max-w-[480px] flex-col gap-[18px] overflow-y-auto rounded-[24px] bg-white p-6 shadow-xl sm:p-8"
            >
              <div className="flex items-center justify-between">
                <h2 id="reminder-modal-title" className="font-display text-[19px] font-extrabold text-[#25291f]">
                  {editing ? "Modifier le rappel" : "Nouveau rappel"}
                </h2>
                <button type="button" onClick={closeModal} aria-label="Fermer" className="text-[20px] text-[#6b6459]">
                  ×
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="reminder-title" className={label}>Rappel</label>
                <input
                  id="reminder-title"
                  value={form.title}
                  onChange={(e) => {
                    setForm({ ...form, title: e.target.value });
                    if (fieldErrors.title) setFieldErrors({ ...fieldErrors, title: undefined });
                  }}
                  maxLength={200}
                  placeholder="Ex. Payer la cantine"
                  aria-invalid={!!fieldErrors.title}
                  aria-describedby={fieldErrors.title ? "reminder-title-error" : undefined}
                  className={`${field} px-3.5 text-[14.5px] ${fieldErrors.title ? "border-[#b23a3a]" : ""}`}
                />
                {fieldErrors.title && (
                  <p id="reminder-title-error" className="text-[12.5px] font-semibold text-[#b23a3a]">{fieldErrors.title}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.3fr_1fr_.8fr]">
                <div className="col-span-2 flex flex-col gap-2 sm:col-span-1">
                  <label htmlFor="reminder-for" className={label}>Pour</label>
                  <select
                    id="reminder-for"
                    value={form.forWho}
                    onChange={(e) => setForm({ ...form, forWho: e.target.value })}
                    className={field}
                  >
                    {members.length > 1 && <option value={ALL}>Tout le foyer</option>}
                    {form.forWho === SEVERAL && editing && (
                      <option value={SEVERAL}>{editing.recipientIds.map(firstName).join(", ")}</option>
                    )}
                    {members.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.userId === user.id ? `${m.firstName} (vous)` : m.firstName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="reminder-date" className={label}>Date</label>
                  <input
                    id="reminder-date"
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    aria-invalid={!!fieldErrors.when}
                    className={`${field} ${fieldErrors.when ? "border-[#b23a3a]" : ""}`}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="reminder-time" className={label}>Heure</label>
                  <input
                    id="reminder-time"
                    type="time"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    aria-invalid={!!fieldErrors.when}
                    className={`${field} ${fieldErrors.when ? "border-[#b23a3a]" : ""}`}
                  />
                </div>
                {fieldErrors.when && (
                  <p role="alert" className="col-span-2 -mt-1 text-[12.5px] font-semibold text-[#b23a3a] sm:col-span-3">
                    {fieldErrors.when}
                  </p>
                )}
              </div>

              <fieldset className="flex flex-col gap-2">
                <legend className={`${label} mb-2`}>Répétition</legend>
                <div className="flex flex-wrap gap-1.5">
                  {RECURRENCES.map((r) => (
                    <Chip key={r.value} on={form.recurrence === r.value} onClick={() => setForm({ ...form, recurrence: r.value })}>
                      {r.label}
                    </Chip>
                  ))}
                </div>
              </fieldset>

              <fieldset className="flex flex-col gap-2">
                <legend className={`${label} mb-2`}>Prévenir</legend>
                <div className="flex flex-wrap gap-1.5">
                  {NOTICES.map((n) => (
                    <Chip key={n.key} on={form.notice === n.key} onClick={() => setForm({ ...form, notice: n.key })}>
                      {n.label}
                    </Chip>
                  ))}
                  <Chip on={form.notice === "custom"} onClick={() => setForm({ ...form, notice: "custom" })}>
                    Personnalisé
                  </Chip>
                </div>
                {form.notice === "custom" && (
                  <div className="flex items-center gap-2 rounded-[10px] bg-[#fbeee6] px-3 py-2.5">
                    <input
                      value={form.customN}
                      onChange={(e) => setForm({ ...form, customN: e.target.value.replace(/[^0-9]/g, "") })}
                      inputMode="numeric"
                      aria-label="Valeur"
                      className="h-[38px] w-16 rounded-[8px] border-[1.5px] border-[#ecd3c3] bg-white px-2.5 text-center text-[14px]"
                    />
                    <select
                      value={form.customUnit}
                      onChange={(e) => setForm({ ...form, customUnit: e.target.value as Unit })}
                      aria-label="Unité"
                      className="h-[38px] rounded-[8px] border-[1.5px] border-[#ecd3c3] bg-white px-2.5 text-[14px] text-[#25291f]"
                    >
                      {UNITS.map((u) => (
                        <option key={u.value} value={u.value}>{u.many}</option>
                      ))}
                    </select>
                    <span className="text-[13.5px] font-semibold text-[#a4511f]">avant</span>
                  </div>
                )}
                {fieldErrors.notice && (
                  <p role="alert" className="text-[12.5px] font-semibold text-[#b23a3a]">{fieldErrors.notice}</p>
                )}
              </fieldset>

              {formError && (
                <p role="alert" className="text-[13px] text-[#b23a3a]">{formError}</p>
              )}

              <div className="sticky -bottom-6 -mx-6 -mb-6 mt-1 flex items-center gap-2.5 border-t border-[#ece8e0] bg-white px-6 py-4 sm:-bottom-8 sm:-mx-8 sm:-mb-8 sm:px-8">
                {editing && (
                  <button
                    type="button"
                    onClick={() => setConfirming(true)}
                    className="px-1 py-3 text-[14px] font-bold text-[#b23a3a]"
                  >
                    Supprimer
                  </button>
                )}
                <span className="flex-1" />
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-[12px] border-[1.5px] border-[#e6e2da] bg-white px-[18px] py-3 text-[14px] font-bold text-[#25291f]"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={busy === "submit"}
                  className="rounded-[12px] bg-[#c1622a] px-5 py-3 text-[14px] font-bold text-white hover:bg-[#93481a] disabled:opacity-50"
                >
                  {busy === "submit" ? "…" : editing ? "Enregistrer" : "Créer le rappel"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
