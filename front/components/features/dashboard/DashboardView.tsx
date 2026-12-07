"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { format, startOfDay } from "date-fns";
import { Plus, TriangleAlert } from "lucide-react";
import { ChoreFormModal, type ChoreFormValues } from "@/components/features/corvees/ChoreFormModal";
import { EventFormModal } from "@/components/features/events/EventFormModal";
import { RoleGuard } from "@/components/guards/RoleGuard";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { GuestBanner } from "@/components/ui/GuestMode";
import { ConfirmDialog } from "@/components/ui/modal/ConfirmDialog";
import { useAuth } from "@/hooks/useAuth";
import { useHousehold } from "@/hooks/useHousehold";
import { useNotification } from "@/hooks/useNotification";
import { useRole } from "@/hooks/useRole";
import { useSSE } from "@/hooks/useSSE";
import { choresStreamPath, createChore, deleteChore, listChores, updateChore, updateChoreStatus } from "@/lib/api/chores.api";
import { createEvent, deleteEvent, eventsStreamPath, listEvents, updateEvent } from "@/lib/api/events.api";
import { listMembers } from "@/lib/api/households.api";
import { createReminder, listReminders, updateReminder } from "@/lib/api/reminders.api";
import { applyChoreChange, tagOptions } from "@/lib/chores";
import {
    agendaHorizon,
    applyEventChange,
    dayTitle,
    filterAgenda,
    isHouseholdEmpty,
    itemsOn,
    longDate,
    myTasksToday,
    NO_AGENDA_FILTERS,
    quickReminderDate,
    shiftAnchor,
    toAgendaItems,
    toMembers,
    upcomingReminders,
    type AgendaFilters,
    type AgendaItem,
    type CalendarView,
    type DashboardData,
} from "@/lib/dashboard";
import { frenchError } from "@/lib/errors";
import type { Chore, ChoreChange } from "@/types/chore-types";
import type { CalendarEvent, CreateEventInput, EventChange } from "@/types/event-types";
import type { HouseholdMember } from "@/types/household-types";
import type { Reminder } from "@/types/reminder-types";
import { TodayPanel, UpcomingReminders } from "./AgendaPanels";
import { Calendar } from "./Calendar";
import { DashboardSkeleton } from "./DashboardSkeleton";
import { WelcomeState } from "./WelcomeState";

const noop = () => () => undefined;

type DashboardViewProps = {
    initial: DashboardData | null;
};

export function DashboardView({ initial }: DashboardViewProps) {
    const user = useAuth();
    const household = useHousehold();
    const { isAdmin, isGuest } = useRole();
    const { notify } = useNotification();
    const router = useRouter();

    // Les dates dépendent du fuseau du navigateur : rien de daté n'est rendu côté serveur.
    const mounted = useSyncExternalStore(
        noop,
        () => true,
        () => false,
    );

    const [chores, setChores] = useState<Chore[]>(initial?.chores ?? []);
    const [events, setEvents] = useState<CalendarEvent[]>(initial?.events ?? []);
    const [reminders, setReminders] = useState<Reminder[]>(initial?.reminders ?? []);
    const [rawMembers, setRawMembers] = useState<HouseholdMember[]>(initial?.members ?? []);
    const [loading, setLoading] = useState(initial === null);
    const [error, setError] = useState<string | null>(null);

    const [today] = useState(() => new Date());
    const [anchor, setAnchor] = useState(() => new Date());
    const [view, setView] = useState<CalendarView>(() =>
        typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches ? "week" : "month",
    );
    const [filters, setFilters] = useState<AgendaFilters>(NO_AGENDA_FILTERS);

    const [choreForm, setChoreForm] = useState<Chore | "new" | null>(null);
    const [eventForm, setEventForm] = useState<CalendarEvent | "new" | null>(null);
    const [choreToDelete, setChoreToDelete] = useState<Chore | null>(null);
    const [eventToDelete, setEventToDelete] = useState<CalendarEvent | null>(null);
    const [deleting, setDeleting] = useState(false);

    const load = useCallback(async () => {
        try {
            const [choreList, eventList, reminderList, memberList] = await Promise.all([
                listChores(household.id),
                listEvents(household.id),
                // Les rappels sont privés : un invité n'y a pas accès.
                isGuest ? Promise.resolve([]) : listReminders(household.id),
                listMembers(household.id),
            ]);
            setChores(choreList);
            setEvents(eventList);
            setReminders(reminderList);
            setRawMembers(memberList);
            setError(null);
        } catch (err) {
            setError(frenchError(err));
        } finally {
            setLoading(false);
        }
    }, [household.id, isGuest]);

    useEffect(() => {
        if (initial === null) {
            (async () => {
                await load();
            })();
        }
    }, [initial, load]);

    useSSE(
        choresStreamPath(household.id),
        {
            created: (data) => setChores((prev) => applyChoreChange(prev, data as ChoreChange)),
            updated: (data) => setChores((prev) => applyChoreChange(prev, data as ChoreChange)),
            deleted: (data) => setChores((prev) => applyChoreChange(prev, data as ChoreChange)),
        },
        { onReconnect: load },
    );

    useSSE(
        eventsStreamPath(household.id),
        {
            created: (data) => setEvents((prev) => applyEventChange(prev, data as EventChange)),
            updated: (data) => setEvents((prev) => applyEventChange(prev, data as EventChange)),
            deleted: (data) => setEvents((prev) => applyEventChange(prev, data as EventChange)),
        },
        { onReconnect: load },
    );

    const members = useMemo(() => toMembers(rawMembers), [rawMembers]);
    // allItems : chaque rappel une fois (compteurs, panneau « Aujourd'hui ») ;
    // calendarItems : les rappels répétés apparaissent à chacune de leurs dates dans la période affichée.
    const allItems = useMemo(() => toAgendaItems(chores, events, reminders), [chores, events, reminders]);
    const horizon = useMemo(() => agendaHorizon(view, anchor, today), [view, anchor, today]);
    const calendarItems = useMemo(
        () => toAgendaItems(chores, events, reminders, horizon),
        [chores, events, reminders, horizon],
    );
    const items = useMemo(() => filterAgenda(calendarItems, filters), [calendarItems, filters]);
    const upcoming = useMemo(() => upcomingReminders(reminders, today), [reminders, today]);
    const choreTags = useMemo(() => tagOptions(chores), [chores]);

    const memberCounts = useMemo(() => {
        const from = startOfDay(today);
        const counts: Record<string, number> = {};
        for (const item of allItems) {
            if (item.done || item.end < from) continue;
            for (const id of item.memberIds) counts[id] = (counts[id] ?? 0) + 1;
        }
        return counts;
    }, [allItems, today]);

    const memberNames = useCallback(
        (ids: string[]) => ids.map((id) => members.find((member) => member.id === id)?.firstName ?? "Ancien membre").join(", "),
        [members],
    );

    const upsertChore = (chore: Chore) =>
        setChores((prev) => applyChoreChange(prev, { type: "updated", householdId: household.id, chore }));
    const upsertEvent = (event: CalendarEvent) =>
        setEvents((prev) => applyEventChange(prev, { type: "updated", householdId: household.id, event }));

    const canChangeStatusOf = (chore: Chore | null) => !isGuest && (chore === null || chore.assignedToId === user.id || isAdmin);

    const openItem = (item: AgendaItem) => {
        if (item.kind === "reminder") return router.push("/rappels");
        if (isGuest) return;
        if (item.kind === "chore") setChoreForm(chores.find((chore) => chore.id === item.id) ?? null);
        else setEventForm(events.find((event) => event.id === item.id) ?? null);
    };

    const canToggle = (item: AgendaItem) => {
        if (isGuest) return false;
        if (item.kind === "chore") return canChangeStatusOf(chores.find((chore) => chore.id === item.id) ?? null);
        if (item.kind !== "reminder") return false;
        // Terminer un rappel répété arrêterait toute la série : on ne coche que les rappels ponctuels,
        // et seulement si on peut les modifier (auteur ou admin, comme côté back).
        const reminder = reminders.find((r) => r.id === item.id);
        return !!reminder && reminder.recurrence === "none" && (reminder.createdById === user.id || isAdmin);
    };

    const toggleItem = async (item: AgendaItem) => {
        if (item.kind === "chore") {
            const chore = chores.find((c) => c.id === item.id);
            if (!chore) return;
            const status = chore.status === "done" ? "todo" : "done";
            upsertChore({ ...chore, status });
            try {
                const updated = await updateChoreStatus(household.id, chore.id, status);
                if (updated) upsertChore(updated);
            } catch (err) {
                upsertChore(chore);
                notify({ type: "error", title: "Impossible de changer le statut", message: frenchError(err) });
            }
            return;
        }
        if (item.kind === "reminder") {
            const replace = (next: Reminder) => setReminders((prev) => prev.map((r) => (r.id === next.id ? next : r)));
            const reminder = reminders.find((r) => r.id === item.id);
            if (!reminder) return;
            replace({ ...reminder, isCompleted: !reminder.isCompleted });
            try {
                replace(await updateReminder(household.id, reminder.id, { isCompleted: !reminder.isCompleted }));
            } catch (err) {
                replace(reminder);
                notify({ type: "error", title: "Impossible de modifier le rappel", message: frenchError(err) });
            }
        }
    };

    const submitChore = async ({ input, status }: ChoreFormValues) => {
        const editing = choreForm !== "new" ? choreForm : null;
        let saved = editing ? await updateChore(household.id, editing.id, input) : await createChore(household.id, input);
        if (status !== saved.status) saved = (await updateChoreStatus(household.id, saved.id, status)) ?? saved;
        upsertChore(saved);
        setChoreForm(null);
        notify({ type: "success", title: editing ? "Corvée modifiée" : "Corvée créée" });
    };

    const submitEvent = async (input: CreateEventInput) => {
        const editing = eventForm !== "new" ? eventForm : null;
        const saved = editing ? await updateEvent(household.id, editing.id, input) : await createEvent(household.id, input);
        upsertEvent(saved);
        setEventForm(null);
        notify({ type: "success", title: editing ? "Événement modifié" : "Événement créé" });
    };

    const createQuickReminder = async (title: string) => {
        const remindAt = quickReminderDate(anchor);
        if (!remindAt) {
            notify({ type: "error", title: "Rappel impossible", message: "Choisissez un jour qui n’est pas encore passé." });
            return;
        }
        try {
            const reminder = await createReminder(household.id, {
                title,
                remindAt: remindAt.toISOString(),
                recipientIds: [user.id],
            });
            setReminders((prev) => [...prev, reminder]);
            notify({
                type: "success",
                title: "Rappel ajouté",
                message: `${longDate(remindAt)} à ${format(remindAt, "HH:mm")}`,
            });
        } catch (err) {
            notify({ type: "error", title: "Rappel impossible", message: frenchError(err) });
        }
    };

    const confirmDelete = async () => {
        setDeleting(true);
        try {
            if (choreToDelete) {
                await deleteChore(household.id, choreToDelete.id);
                setChores((prev) => prev.filter((chore) => chore.id !== choreToDelete.id));
                setChoreToDelete(null);
                setChoreForm(null);
                notify({ type: "success", title: "Corvée supprimée" });
            } else if (eventToDelete) {
                await deleteEvent(household.id, eventToDelete.id);
                setEvents((prev) => prev.filter((event) => event.id !== eventToDelete.id));
                setEventToDelete(null);
                setEventForm(null);
                notify({ type: "success", title: "Événement supprimé" });
            }
        } catch (err) {
            notify({ type: "error", title: "Suppression impossible", message: frenchError(err) });
        } finally {
            setDeleting(false);
        }
    };

    const tasks = mounted ? myTasksToday(allItems, user.id, today) : 0;
    const editingChore = choreForm !== "new" ? choreForm : null;
    const editingEvent = eventForm !== "new" ? eventForm : null;
    const empty = !loading && !error && isHouseholdEmpty({ chores, events, reminders });

    return (
        <main className="mx-auto w-full max-w-7xl px-5 pb-12 pt-6 lg:px-10 lg:pb-16 lg:pt-10">
            <RoleGuard roles={["guest"]}>
                <GuestBanner className="mb-4 lg:mb-6" />
            </RoleGuard>
            <header className="mb-4 flex flex-wrap items-end justify-between gap-4 lg:mb-6">
                <div className="flex flex-col gap-0.5 lg:gap-1">
                    <h1 className="font-display text-[22px] font-extrabold text-ink lg:text-[26px]">Bonjour {user.firstName}</h1>
                    <p className="min-h-5 text-[13px] text-ink-soft lg:text-sm">
                        {mounted &&
                            `${longDate(today)} · ${
                                tasks === 0
                                    ? "rien de prévu pour vous aujourd'hui"
                                    : `${tasks} tâche${tasks > 1 ? "s" : ""} pour vous aujourd'hui`
                            }`}
                    </p>
                </div>
                <RoleGuard roles={["admin", "member"]}>
                    <div className="hidden gap-2.5 lg:flex">
                        <Button variant="secondary" size="form" onClick={() => setEventForm("new")}>
                            + Événement
                        </Button>
                        <Button size="form" onClick={() => setChoreForm("new")}>
                            + Nouvelle corvée
                        </Button>
                    </div>
                </RoleGuard>
            </header>

            {!mounted || loading ? (
                <DashboardSkeleton header={false} />
            ) : error ? (
                <EmptyState
                    tone="danger"
                    icon={<TriangleAlert aria-hidden />}
                    title="Impossible de charger le tableau de bord"
                    message="Vérifiez votre connexion puis réessayez."
                    action={
                        <Button variant="secondary" onClick={() => load()}>
                            Réessayer
                        </Button>
                    }
                    className="rounded-[20px] border border-line bg-white"
                />
            ) : empty ? (
                <WelcomeState
                    householdName={household.name}
                    canCreate={!isGuest}
                    onCreateChore={() => setChoreForm("new")}
                    onCreateEvent={() => setEventForm("new")}
                />
            ) : (
                <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6">
                    <div className="flex min-w-0 flex-col gap-4">
                        <Calendar
                            view={view}
                            anchor={anchor}
                            today={today}
                            items={items}
                            filters={filters}
                            members={members}
                            memberCounts={memberCounts}
                            currentUserId={user.id}
                            memberNames={memberNames}
                            onViewChange={setView}
                            onAnchorChange={setAnchor}
                            onShift={(step) => setAnchor((current) => shiftAnchor(view, current, step))}
                            onFiltersChange={setFilters}
                            onOpenItem={openItem}
                        />
                        <TodayPanel
                            layout="mobile"
                            title={dayTitle(anchor, today)}
                            items={itemsOn(items, anchor)}
                            currentUserId={user.id}
                            memberNames={memberNames}
                            canToggle={canToggle}
                            onToggle={toggleItem}
                            onOpen={openItem}
                        />
                    </div>
                    <aside className="flex flex-col gap-6">
                        <TodayPanel
                            layout="desktop"
                            title="Aujourd'hui"
                            items={itemsOn(allItems, today)}
                            currentUserId={user.id}
                            memberNames={memberNames}
                            canToggle={canToggle}
                            onToggle={toggleItem}
                            onOpen={openItem}
                        />
                        {!isGuest && (
                            <UpcomingReminders
                                reminders={upcoming}
                                day={anchor}
                                canCreate
                                memberNames={memberNames}
                                onCreate={createQuickReminder}
                            />
                        )}
                    </aside>
                </div>
            )}

            {mounted && !loading && !error && !empty && (
                <RoleGuard roles={["admin", "member"]}>
                    <div className="mt-4 flex flex-col gap-2.5 lg:hidden">
                        <Button fullWidth icon={<Plus size={16} aria-hidden />} onClick={() => setChoreForm("new")}>
                            Nouvelle corvée
                        </Button>
                        <Button variant="secondary" fullWidth onClick={() => setEventForm("new")}>
                            Nouvel événement
                        </Button>
                    </div>
                </RoleGuard>
            )}

            {choreForm !== null && (
                <ChoreFormModal
                    key={editingChore?.id ?? "new"}
                    chore={editingChore}
                    members={members}
                    currentUserId={user.id}
                    shoppingLists={[]}
                    itemCounts={{}}
                    tagOptions={choreTags}
                    initialStatus="todo"
                    canChangeStatus={canChangeStatusOf(editingChore)}
                    canDelete={editingChore !== null && (editingChore.createdById === user.id || isAdmin)}
                    onClose={() => setChoreForm(null)}
                    onSubmit={submitChore}
                    onDelete={setChoreToDelete}
                />
            )}

            {eventForm !== null && (
                <EventFormModal
                    key={editingEvent?.id ?? "new"}
                    event={editingEvent}
                    defaultDay={anchor}
                    members={members}
                    currentUserId={user.id}
                    canDelete={editingEvent !== null && (editingEvent.createdById === user.id || isAdmin)}
                    onClose={() => setEventForm(null)}
                    onSubmit={submitEvent}
                    onDelete={setEventToDelete}
                />
            )}

            <ConfirmDialog
                open={choreToDelete !== null || eventToDelete !== null}
                title={choreToDelete ? "Supprimer la corvée ?" : "Supprimer l’événement ?"}
                message={`« ${choreToDelete?.name ?? eventToDelete?.name ?? ""} » sera supprimé${choreToDelete ? "e" : ""} pour tout le foyer.`}
                confirmLabel="Supprimer"
                loadingLabel="Suppression…"
                danger
                loading={deleting}
                onConfirm={confirmDelete}
                onCancel={() => {
                    setChoreToDelete(null);
                    setEventToDelete(null);
                }}
            />
        </main>
    );
}
