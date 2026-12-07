"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Bell, BellRing, ChevronDown, Plus, Repeat, Trash2, TriangleAlert } from "lucide-react";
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
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { GuestBanner } from "@/components/ui/GuestMode";
import { INLINE_FIELD } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { Avatar } from "@/components/ui/avatar/Avatar";
import { AvatarGroup } from "@/components/ui/avatar/AvatarGroup";
import { CheckboxMenu } from "@/components/ui/filters/CheckboxMenu";
import { ViewSwitch } from "@/components/ui/filters/ViewSwitch";
import { Loader } from "@/components/ui/loading/Loader";
import { ConfirmDialog } from "@/components/ui/modal/ConfirmDialog";
import { Modal } from "@/components/ui/modal/Modal";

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

type TypeFilter = "all" | "once" | "rec";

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

const FORM_ID = "reminder-form";
const CARD = "rounded-[18px] bg-white";
const LABEL = "text-[13px] font-semibold text-ink-strong";
const FIELD = `${INLINE_FIELD} h-11 px-3 text-[14px]`;
const FIELD_ERROR = "text-[12.5px] font-medium text-danger";
const BADGE = "rounded-md bg-skeleton px-[7px] py-0.5 text-[11.5px] font-bold text-ink-muted";

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-lg border-[1.5px] px-3 py-[7px] text-[12.5px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
        on ? "border-brand bg-brand-pale text-brand-dark" : "border-line bg-white text-ink-muted hover:border-ink-faint"
      }`}
    >
      {children}
    </button>
  );
}

export default function RappelsPage() {
  const user = useAuth();
  const household = useHousehold();
  const { isAdmin, isGuest } = useRole();

  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [members, setMembers] = useState<HouseholdMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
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
      setMembers(allMembers.filter((m) => m.status === "active"));
      setLoadError(false);
    } catch {
      setLoadError(true);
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

  const typeTabs = (
    [
      { value: "all", label: "Tous" },
      { value: "once", label: "Ponctuels" },
      { value: "rec", label: "Récurrents" },
    ] as { value: TypeFilter; label: string }[]
  ).map((t) => ({
    value: t.value,
    label: `${t.label} · ${pending.filter((r) => byMember(r) && byType(r, t.value)).length}`,
  }));

  const avatarMembers = useMemo(() => members.map((m) => ({ id: m.userId, firstName: m.firstName })), [members]);
  const selectedMembers = avatarMembers.filter((m) => memberFilter.includes(m.id));
  const memberLabel =
    selectedMembers.length === 0
      ? "Tout le foyer"
      : selectedMembers.length === 1
        ? selectedMembers[0].firstName
        : `${selectedMembers.length} membres`;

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
    if (busy === "submit" || busy === "delete") return;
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
      setModal(null);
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
      setModal(null);
      setConfirming(false);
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

  function retry() {
    setLoading(true);
    void load();
  }

  // --- Affichage ---

  function renderRow(r: Reminder, index: number) {
    const manageable = canManage(r);
    const at = new Date(r.remindAt);
    const time = timeInput(at);
    const done = r.isCompleted;
    const content = (
      <>
        <span className="flex w-[58px] shrink-0 flex-col items-center rounded-xl bg-brand-pale py-1.5">
          <span className="font-display text-[15px] font-extrabold tabular-nums text-brand-dark">{time}</span>
          {done && (
            <span className="text-[10.5px] font-semibold text-ink-faint">
              {at.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
            </span>
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
          <span className="truncate text-[15px] font-semibold text-ink-strong">{r.title}</span>
          <span className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-soft">
            <span className="flex items-center gap-[5px]">
              <Repeat size={13} aria-hidden />
              {recurrenceLabel(r.recurrence)}
            </span>
            <span className="text-ink-ghost" aria-hidden="true">·</span>
            <span className="flex items-center gap-[5px]">
              <Bell size={13} aria-hidden />
              {noticeLabel(r.notifyBeforeMinutes)}
            </span>
            <span className="text-ink-ghost sm:hidden" aria-hidden="true">·</span>
            <span className="sm:hidden">pour {forLabel(r)}</span>
            {r.isPaused && !done && <span className={BADGE}>En pause</span>}
            {done && <span className={BADGE}>Passé</span>}
          </span>
        </span>
        <span className="hidden w-[150px] shrink-0 truncate text-right text-[13px] font-semibold text-ink-strong sm:block">
          {forLabel(r)}
        </span>
      </>
    );

    return (
      <li
        key={r.id}
        className={`flex items-center gap-4 py-3.5 ${index > 0 ? "border-t border-line-soft" : ""} ${
          r.isPaused || done ? "opacity-55" : ""
        }`}
      >
        {manageable ? (
          <button
            type="button"
            onClick={() => openEdit(r)}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-4 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            aria-label={`Modifier le rappel « ${r.title} »`}
          >
            {content}
          </button>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-4">{content}</div>
        )}
        {manageable && !done && (
          <span className="flex size-11 shrink-0 items-center justify-center">
            <Switch
              checked={!r.isPaused}
              onChange={() => togglePause(r)}
              disabled={busy === r.id}
              aria-label={r.isPaused ? `Réactiver « ${r.title} »` : `Mettre en pause « ${r.title} »`}
            />
          </span>
        )}
      </li>
    );
  }

  if (loading) return <Loader />;

  const footer = (
    <>
      {editing && (
        <Button variant="danger-ghost" fullWidth={false} onClick={() => setConfirming(true)} disabled={busy === "submit"}>
          Supprimer
        </Button>
      )}
      <span className="flex-1" />
      <Button variant="secondary" size="form" fullWidth={false} onClick={closeModal} disabled={busy === "submit"}>
        Annuler
      </Button>
      <Button type="submit" form={FORM_ID} size="form" fullWidth={false} loading={busy === "submit"}>
        {editing ? "Enregistrer" : "Créer le rappel"}
      </Button>
    </>
  );

  return (
    <div>
      <main className="mx-auto flex w-full max-w-[960px] flex-col gap-6 px-5 pb-12 pt-6 lg:px-10 lg:pb-16 lg:pt-10">
        {isGuest && <GuestBanner />}

        <header className="flex items-start justify-between gap-4 lg:items-end">
          <div className="flex flex-col gap-0.5 lg:gap-1">
            <h1 className="font-display text-[22px] font-extrabold text-ink lg:text-[26px]">Rappels</h1>
            <p className="text-[13px] text-ink-soft lg:text-sm">{subtitle}</p>
          </div>
          {!isGuest && !loadError && (
            <Button size="form" fullWidth={false} icon={<Plus size={16} aria-hidden />} onClick={openCreate}>
              Nouveau rappel
            </Button>
          )}
        </header>

        {loadError ? (
          <EmptyState
            tone="danger"
            icon={<TriangleAlert aria-hidden />}
            title="Impossible de charger les rappels"
            message="Vérifiez votre connexion puis réessayez."
            action={<Button variant="secondary" onClick={retry}>Réessayer</Button>}
            className={CARD}
          />
        ) : (
          <>
            {error && (
              <p role="alert" className="rounded-xl border border-danger-line bg-white px-4 py-3 text-[13px] text-danger">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <ViewSwitch label="Type de rappel" options={typeTabs} value={typeFilter} onChange={setTypeFilter} />
              <span className="hidden h-5.5 w-px bg-line sm:block" aria-hidden="true" />
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setMemberMenu(true)}
                  aria-haspopup="dialog"
                  aria-label={`Filtrer par destinataire : ${memberLabel}`}
                  className={`flex h-10 cursor-pointer items-center gap-2 rounded-full border bg-white pl-1.5 pr-3 lg:h-9 lg:gap-2.5 ${
                    memberFilter.length ? "border-brand" : "border-line"
                  }`}
                >
                  <AvatarGroup
                    members={selectedMembers.length ? selectedMembers : avatarMembers}
                    max={3}
                    size={26}
                    currentUserId={user.id}
                  />
                  <span className="text-[13px] font-semibold text-ink-strong">{memberLabel}</span>
                  <ChevronDown size={14} strokeWidth={2.5} className="text-ink-faint" aria-hidden />
                </button>
                <CheckboxMenu
                  open={memberMenu}
                  onClose={() => setMemberMenu(false)}
                  title="Rappels pour"
                  options={members.map((m) => ({
                    value: m.userId,
                    label: m.userId === user.id ? `${m.firstName} (moi)` : m.firstName,
                    count: pending.filter((r) => r.recipientIds.includes(m.userId)).length,
                    leading: <Avatar firstName={m.firstName} size={28} isMe={m.userId === user.id} />,
                  }))}
                  selected={memberFilter}
                  onApply={setMemberFilter}
                />
              </div>
            </div>

            {pending.length === 0 && sent.length === 0 ? (
              <EmptyState
                icon={<BellRing aria-hidden />}
                title="Aucun rappel pour le moment"
                message="Loyer, poubelles, rendez-vous : créez un rappel et choisissez qui prévenir."
                role={household.role}
                action={<Button icon={<Plus size={16} aria-hidden />} onClick={openCreate}>Créer un rappel</Button>}
                className={CARD}
              />
            ) : visible.length === 0 ? (
              <EmptyState
                tone="neutral"
                title="Aucun rappel pour ce filtre"
                message="Essayez un autre type ou d’autres membres."
                className={CARD}
              />
            ) : (
              <div className="flex flex-col gap-5">
                {groups.map((rows) => (
                  <section key={rows[0].id} className="flex flex-col gap-2">
                    <h2 className="pl-1 text-[12.5px] font-bold uppercase tracking-[.04em] text-ink-soft">
                      {dayTitle(new Date(rows[0].remindAt))}
                    </h2>
                    <ul className={`flex flex-col px-4 py-1 sm:px-5 ${CARD}`}>{rows.map(renderRow)}</ul>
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
                  className="flex cursor-pointer items-center gap-1 self-start pl-1 text-[12.5px] font-bold uppercase tracking-[.04em] text-ink-soft hover:text-ink"
                >
                  Passés · {sent.length}
                  <ChevronDown size={14} strokeWidth={2.5} className={showSent ? "rotate-180" : ""} aria-hidden />
                </button>
                {showSent && <ul className={`flex flex-col px-4 py-1 sm:px-5 ${CARD}`}>{sent.map(renderRow)}</ul>}
              </section>
            )}
          </>
        )}

        {form && (
          <Modal
            open={modal !== null && !confirming}
            onClose={closeModal}
            title={editing ? "Modifier le rappel" : "Nouveau rappel"}
            size="lg"
            footer={footer}
          >
            <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="flex flex-col gap-[18px]">
              <div className="flex flex-col gap-2">
                <label htmlFor="reminder-title" className={LABEL}>Rappel</label>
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
                  className={`${FIELD} ${fieldErrors.title ? "border-danger!" : ""}`}
                />
                {fieldErrors.title && (
                  <p id="reminder-title-error" className={FIELD_ERROR}>{fieldErrors.title}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.3fr_1fr_.8fr]">
                <div className="col-span-2 flex flex-col gap-2 sm:col-span-1">
                  <label htmlFor="reminder-for" className={LABEL}>Pour</label>
                  <Select
                    id="reminder-for"
                    value={form.forWho}
                    onChange={(e) => setForm({ ...form, forWho: e.target.value })}
                  >
                    {members.length > 1 && <option value={ALL}>Tout le foyer</option>}
                    {form.forWho === SEVERAL && editing && (
                      <option value={SEVERAL}>{editing.recipientIds.map(firstName).join(", ")}</option>
                    )}
                    {members.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.userId === user.id ? `${m.firstName} (moi)` : m.firstName}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="reminder-date" className={LABEL}>Date</label>
                  <input
                    id="reminder-date"
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    aria-invalid={!!fieldErrors.when}
                    aria-describedby={fieldErrors.when ? "reminder-when-error" : undefined}
                    className={`${FIELD} ${fieldErrors.when ? "border-danger!" : ""}`}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="reminder-time" className={LABEL}>Heure</label>
                  <input
                    id="reminder-time"
                    type="time"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    aria-invalid={!!fieldErrors.when}
                    aria-describedby={fieldErrors.when ? "reminder-when-error" : undefined}
                    className={`${FIELD} ${fieldErrors.when ? "border-danger!" : ""}`}
                  />
                </div>
                {fieldErrors.when && (
                  <p id="reminder-when-error" role="alert" className={`col-span-2 -mt-1 sm:col-span-3 ${FIELD_ERROR}`}>
                    {fieldErrors.when}
                  </p>
                )}
              </div>

              <fieldset className="flex flex-col gap-2">
                <legend className={`${LABEL} mb-2`}>Répétition</legend>
                <div className="flex flex-wrap gap-1.5">
                  {RECURRENCES.map((r) => (
                    <Chip key={r.value} on={form.recurrence === r.value} onClick={() => setForm({ ...form, recurrence: r.value })}>
                      {r.label}
                    </Chip>
                  ))}
                </div>
              </fieldset>

              <fieldset className="flex flex-col gap-2">
                <legend className={`${LABEL} mb-2`}>Prévenir</legend>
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
                  <div className="flex items-center gap-2 rounded-[10px] bg-brand-pale px-3 py-2.5">
                    <input
                      value={form.customN}
                      onChange={(e) => setForm({ ...form, customN: e.target.value.replace(/[^0-9]/g, "") })}
                      inputMode="numeric"
                      aria-label="Valeur"
                      className="h-[38px] w-16 rounded-lg border-[1.5px] border-brand-soft bg-white px-2.5 text-center text-[14px] text-ink outline-none focus:border-brand"
                    />
                    <Select
                      value={form.customUnit}
                      onChange={(e) => setForm({ ...form, customUnit: e.target.value as Unit })}
                      aria-label="Unité"
                      className="h-[38px] border-brand-soft! bg-white! py-0"
                    >
                      {UNITS.map((u) => (
                        <option key={u.value} value={u.value}>{u.many}</option>
                      ))}
                    </Select>
                    <span className="text-[13.5px] font-semibold text-brand-dark">avant</span>
                  </div>
                )}
                {fieldErrors.notice && (
                  <p role="alert" className={FIELD_ERROR}>{fieldErrors.notice}</p>
                )}
              </fieldset>

              {formError && (
                <p role="alert" className="text-[13px] text-danger">{formError}</p>
              )}
            </form>
          </Modal>
        )}

        <ConfirmDialog
          open={confirming && editing !== null}
          title="Supprimer ce rappel ?"
          message={editing ? `« ${editing.title} » ne sera plus envoyé. Cette action est irréversible.` : ""}
          confirmLabel="Supprimer"
          loadingLabel="Suppression…"
          danger
          loading={busy === "delete"}
          icon={<Trash2 size={22} aria-hidden />}
          onConfirm={handleDelete}
          onCancel={() => setConfirming(false)}
        />
      </main>
    </div>
  );
}
