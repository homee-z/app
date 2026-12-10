"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Inbox, Plus, Search, TriangleAlert } from "lucide-react";
import { ChoreFiltersBar } from "@/components/features/corvees/ChoreFiltersBar";
import { ChoreFormModal, type ChoreFormValues } from "@/components/features/corvees/ChoreFormModal";
import { KanbanBoard } from "@/components/features/corvees/KanbanBoard";
import { RoleGuard } from "@/components/guards/RoleGuard";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { GuestBanner } from "@/components/ui/GuestMode";
import { Loader } from "@/components/ui/loading/Loader";
import { ConfirmDialog } from "@/components/ui/modal/ConfirmDialog";
import { useAuth } from "@/hooks/useAuth";
import { useHousehold } from "@/hooks/useHousehold";
import { useNotification } from "@/hooks/useNotification";
import { useRole } from "@/hooks/useRole";
import { useSSE } from "@/hooks/useSSE";
import {
    choresStreamPath,
    createChore,
    deleteChore,
    listChores,
    updateChore,
    updateChoreStatus,
} from "@/lib/api/chores.api";
import { listMembers } from "@/lib/api/households.api";
import { listShoppingItems } from "@/lib/api/shopping-items.api";
import { linkShoppingListToChore, listShoppingLists } from "@/lib/api/shopping-lists.api";
import {
    applyChoreChange,
    collectTags,
    currentWeek,
    filterChores,
    groupByStatus,
    hasActiveFilters,
    NEXT_STATUS_ACTION,
    NO_FILTERS,
    tagOptions,
    type ChoreFilters,
} from "@/lib/chores";
import { frenchError } from "@/lib/errors";
import type { Chore, ChoreChange, ChoreStatus } from "@/types/chore-types";
import type { Member } from "@/types/household-types";
import type { ShoppingList } from "@/types/shopping-list-types";

const EMPTY_CARD = "rounded-[20px] border border-line bg-white";

export default function CorveesPage() {
    const user = useAuth();
    const household = useHousehold();
    const { isAdmin, isGuest } = useRole();
    const { notify } = useNotification();

    const [chores, setChores] = useState<Chore[]>([]);
    const [members, setMembers] = useState<Member[]>([]);
    const [shoppingLists, setShoppingLists] = useState<ShoppingList[]>([]);
    const [itemCounts, setItemCounts] = useState<Record<string, number>>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filters, setFilters] = useState<ChoreFilters>(NO_FILTERS);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Chore | null>(null);
    const [createStatus, setCreateStatus] = useState<ChoreStatus>("todo");
    const [toDelete, setToDelete] = useState<Chore | null>(null);
    const [deleting, setDeleting] = useState(false);

    const loadShoppingLists = useCallback(async () => {
        try {
            const lists = await listShoppingLists(household.id);
            setShoppingLists(lists);
            const counts = await Promise.all(
                lists.map(async (list) => [list.id, (await listShoppingItems(household.id, list.id)).length] as const),
            );
            setItemCounts(Object.fromEntries(counts));
        } catch {
            setShoppingLists([]);
        }
    }, [household.id]);

    const load = useCallback(async () => {
        try {
            const [choreList, memberList] = await Promise.all([
                listChores(household.id),
                listMembers(household.id),
            ]);
            setChores(choreList);
            setMembers(
                memberList
                    .filter((member) => member.status === "active")
                    .map((member) => ({ id: member.userId, firstName: member.firstName, role: member.role })),
            );
            setError(null);
        } catch (err) {
            setError(frenchError(err));
        } finally {
            setLoading(false);
        }
    }, [household.id]);

    useEffect(() => {
        (async () => {
            await Promise.all([load(), loadShoppingLists()]);
        })();
    }, [load, loadShoppingLists]);

    const handleChange = (data: unknown) => setChores((prev) => applyChoreChange(prev, data as ChoreChange));

    useSSE(
        choresStreamPath(household.id),
        { created: handleChange, updated: handleChange, deleted: handleChange },
        { onReconnect: load },
    );

    const upsert = (chore: Chore) =>
        setChores((prev) => applyChoreChange(prev, { type: "updated", householdId: household.id, chore }));

    const week = useMemo(() => currentWeek(), []);
    const visible = useMemo(() => filterChores(chores, filters), [chores, filters]);
    const columns = useMemo(() => groupByStatus(visible), [visible]);
    const filterTags = useMemo(() => collectTags(chores), [chores]);
    const formTags = useMemo(() => tagOptions(chores), [chores]);
    const weekChores = chores.filter((chore) => week.contains(chore.dueDate));
    const weekDone = weekChores.filter((chore) => chore.status === "done").length;

    const openCreate = (status: ChoreStatus = "todo") => {
        setEditing(null);
        setCreateStatus(status);
        setFormOpen(true);
    };

    const openEdit = (chore: Chore) => {
        if (isGuest) return;
        setEditing(chore);
        setFormOpen(true);
    };

    const closeForm = () => {
        setFormOpen(false);
        setEditing(null);
    };

    const canChangeStatusOf = (chore: Chore | null) =>
        !isGuest && (chore === null || chore.assignedToId === user.id || isAdmin);

    const handleSubmit = async ({ input, status, shoppingListId }: ChoreFormValues) => {
        let saved = editing
            ? await updateChore(household.id, editing.id, input)
            : await createChore(household.id, input);
        if (status !== saved.status) {
            saved = (await updateChoreStatus(household.id, saved.id, status)) ?? saved;
        }
        upsert(saved);
        const title = editing ? "Corvée modifiée" : "Corvée créée";
        closeForm();

        const alreadyLinked = shoppingLists.some((list) => list.id === shoppingListId && list.choreId === saved.id);
        if (shoppingListId && !alreadyLinked) {
            try {
                const linked = await linkShoppingListToChore(household.id, shoppingListId, saved.id);
                setShoppingLists((prev) => prev.map((list) => (list.id === linked.id ? linked : list)));
            } catch (err) {
                notify({ type: "warning", title, message: `La liste de courses n’a pas pu être liée : ${frenchError(err)}` });
                return;
            }
        }

        notify({ type: "success", title });
    };

    const handleMove = async (chore: Chore, status: ChoreStatus) => {
        upsert({ ...chore, status });
        try {
            const updated = await updateChoreStatus(household.id, chore.id, status);
            if (updated) upsert(updated);
        } catch (err) {
            upsert(chore);
            notify({ type: "error", title: "Impossible de changer le statut", message: frenchError(err) });
        }
    };

    const handleAdvance = (chore: Chore) => handleMove(chore, NEXT_STATUS_ACTION[chore.status].next);

    const handleDelete = async () => {
        if (!toDelete) return;
        setDeleting(true);
        try {
            await deleteChore(household.id, toDelete.id);
            setChores((prev) => prev.filter((chore) => chore.id !== toDelete.id));
            notify({ type: "success", title: "Corvée supprimée" });
            setToDelete(null);
            closeForm();
        } catch (err) {
            notify({ type: "error", title: "Suppression impossible", message: frenchError(err) });
        } finally {
            setDeleting(false);
        }
    };

    if (loading) return <Loader feature="corvees" />;

    return (
        <main className="mx-auto w-full max-w-7xl px-5 pb-12 pt-6 lg:px-10 lg:pb-16 lg:pt-10">
            <RoleGuard roles={["guest"]}>
                <GuestBanner className="mb-4 lg:mb-6" />
            </RoleGuard>
            <header className="mb-4 flex items-start justify-between gap-4 lg:mb-6 lg:items-end">
                <div className="flex flex-col gap-0.5 lg:gap-1">
                    <h1 className="font-display text-[22px] font-extrabold text-ink lg:text-[26px]">Corvées</h1>
                    <p className="text-[13px] text-ink-soft lg:text-sm">
                        <span className="lg:hidden">{week.short}</span>
                        <span className="hidden lg:inline">
                            {week.long} · {weekChores.length} corvée{weekChores.length > 1 ? "s" : ""} · {weekDone} terminée{weekDone > 1 ? "s" : ""}
                        </span>
                    </p>
                </div>
                <RoleGuard roles={["admin", "member"]}>
                    <button
                        type="button"
                        onClick={() => openCreate()}
                        aria-label="Ajouter une corvée"
                        className="flex size-11 cursor-pointer items-center justify-center rounded-xl bg-brand text-white hover:bg-brand-darker lg:hidden"
                    >
                        <Plus size={20} strokeWidth={2.5} aria-hidden />
                    </button>
                    <button
                        type="button"
                        onClick={() => openCreate()}
                        className="hidden cursor-pointer rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white hover:bg-brand-darker lg:block"
                    >
                        + Ajouter
                    </button>
                </RoleGuard>
            </header>

            {error ? (
                <EmptyState
                    tone="danger"
                    icon={<TriangleAlert aria-hidden />}
                    title="Impossible de charger les corvées"
                    message="Vérifiez votre connexion puis réessayez."
                    action={<Button variant="secondary" onClick={() => load()}>Réessayer</Button>}
                    className={EMPTY_CARD}
                />
            ) : chores.length === 0 ? (
                <EmptyState
                    icon={<Inbox aria-hidden />}
                    title="Aucune corvée pour l’instant"
                    message="Créez votre première corvée et répartissez les tâches entre les membres du foyer."
                    role={household.role}
                    action={<Button icon={<Plus size={16} aria-hidden />} onClick={() => openCreate()}>Créer une corvée</Button>}
                    className={EMPTY_CARD}
                />
            ) : (
                <>
                    <ChoreFiltersBar
                        filters={filters}
                        members={members}
                        tags={filterTags}
                        currentUserId={user.id}
                        onChange={setFilters}
                    />
                    {visible.length === 0 && hasActiveFilters(filters) ? (
                        <EmptyState
                            tone="neutral"
                            icon={<Search aria-hidden />}
                            title="Aucun résultat"
                            message="Aucune corvée ne correspond à ces filtres."
                            action={<Button variant="secondary" onClick={() => setFilters(NO_FILTERS)}>Réinitialiser les filtres</Button>}
                            className={EMPTY_CARD}
                        />
                    ) : (
                        <KanbanBoard
                            columns={columns}
                            members={members}
                            currentUserId={user.id}
                            canEdit={!isGuest}
                            isAdmin={isAdmin}
                            onOpen={openEdit}
                            onAdvance={handleAdvance}
                            onMove={handleMove}
                            onAddIn={openCreate}
                        />
                    )}
                </>
            )}

            {formOpen && (
                <ChoreFormModal
                    key={editing?.id ?? "new"}
                    chore={editing}
                    members={members}
                    currentUserId={user.id}
                    shoppingLists={shoppingLists}
                    itemCounts={itemCounts}
                    tagOptions={formTags}
                    initialStatus={createStatus}
                    canChangeStatus={canChangeStatusOf(editing)}
                    canDelete={editing !== null && (editing.createdById === user.id || isAdmin)}
                    onClose={closeForm}
                    onSubmit={handleSubmit}
                    onDelete={setToDelete}
                />
            )}

            <ConfirmDialog
                open={toDelete !== null}
                title="Supprimer la corvée ?"
                message={`« ${toDelete?.name ?? ""} » sera supprimée pour tout le foyer.`}
                confirmLabel="Supprimer"
                loadingLabel="Suppression…"
                danger
                loading={deleting}
                onConfirm={handleDelete}
                onCancel={() => setToDelete(null)}
            />
        </main>
    );
}
