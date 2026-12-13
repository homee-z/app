"use client";

import { useState, type ReactNode } from "react";
import {
    DndContext,
    DragOverlay,
    KeyboardSensor,
    PointerSensor,
    useDraggable,
    useDroppable,
    useSensor,
    useSensors,
    type Announcements,
    type DragEndEvent,
    type DragStartEvent,
} from "@dnd-kit/core";
import { ChoreCard } from "@/components/features/corvees/ChoreCard";
import { CHORE_STATUSES, STATUS_LABEL } from "@/lib/chores";
import type { Chore, ChoreStatus } from "@/types/chore-types";
import type { Member } from "@/types/household-types";

const STATUS_DOT: Record<ChoreStatus, string> = {
    todo: "bg-ink-subtle",
    in_progress: "bg-brand",
    done: "bg-success-dark",
};

// Les colonnes prennent la hauteur de l’écran (moins l’en-tête de la page et les filtres, avec un minimum
// pour les petits écrans) et leur liste défile à l’intérieur. Toute la colonne reste une zone de dépôt.
const COLUMN_HEIGHT = "h-[max(24rem,calc(100dvh-20rem))]";
// Les marges négatives laissent la place au contour de focus des cartes.
const COLUMN_LIST = "-m-1 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain p-1 scrollbar-soft";

type KanbanBoardProps = {
    columns: Record<ChoreStatus, Chore[]>;
    members: Member[];
    currentUserId: string;
    canEdit: boolean;
    isAdmin: boolean;
    onOpen: (chore: Chore) => void;
    onAdvance: (chore: Chore) => void;
    onMove: (chore: Chore, status: ChoreStatus) => void;
    onAddIn: (status: ChoreStatus) => void;
};

function DroppableColumn({ status, children }: { status: ChoreStatus; children: ReactNode }) {
    const { setNodeRef, isOver } = useDroppable({ id: status });
    return (
        <section
            ref={setNodeRef}
            aria-label={STATUS_LABEL[status]}
            className={`flex ${COLUMN_HEIGHT} flex-col gap-2.5 rounded-[20px] bg-skeleton p-3.5 transition-shadow
                ${isOver ? "ring-2 ring-brand/40" : ""}`}
        >
            {children}
        </section>
    );
}

function DraggableCard({ chore, disabled, children }: { chore: Chore; disabled: boolean; children: ReactNode }) {
    const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id: chore.id, disabled });
    return (
        <li
            ref={setNodeRef}
            {...attributes}
            {...listeners}
            aria-roledescription="corvée déplaçable"
            className={`rounded-[14px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand
                ${disabled ? "" : "cursor-grab active:cursor-grabbing"} ${isDragging ? "opacity-40" : ""}`}
        >
            {children}
        </li>
    );
}

export function KanbanBoard({ columns, members, currentUserId, canEdit, isAdmin, onOpen, onAdvance, onMove, onAddIn }: KanbanBoardProps) {
    const [mobileTab, setMobileTab] = useState<ChoreStatus>("todo");
    const [dragged, setDragged] = useState<Chore | null>(null);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
        useSensor(KeyboardSensor),
    );

    const all = CHORE_STATUSES.flatMap((status) => columns[status]);
    const findChore = (id: string | number) => all.find((chore) => chore.id === id) ?? null;

    const assigneeName = (userId: string) =>
        members.find((member) => member.id === userId)?.firstName ?? "Ancien membre";

    const canMove = (chore: Chore) => canEdit && (chore.assignedToId === currentUserId || isAdmin);

    const card = (chore: Chore) => (
        <ChoreCard
            chore={chore}
            assigneeName={assigneeName(chore.assignedToId)}
            isMe={chore.assignedToId === currentUserId}
            hasReminder={chore.reminder !== null}
            canEdit={canEdit}
            canChangeStatus={canMove(chore)}
            onOpen={onOpen}
            onAdvance={onAdvance}
        />
    );

    const handleDragStart = ({ active }: DragStartEvent) => setDragged(findChore(active.id));

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        setDragged(null);
        const chore = findChore(active.id);
        const status = over?.id as ChoreStatus | undefined;
        if (chore && status && status !== chore.status) onMove(chore, status);
    };

    const announcements: Announcements = {
        onDragStart: ({ active }) => `Corvée « ${findChore(active.id)?.name ?? ""} » saisie.`,
        onDragOver: ({ over }) => (over ? `Au-dessus de la colonne ${STATUS_LABEL[over.id as ChoreStatus]}.` : "Hors des colonnes."),
        onDragEnd: ({ active, over }) =>
            over ? `Corvée « ${findChore(active.id)?.name ?? ""} » déplacée dans ${STATUS_LABEL[over.id as ChoreStatus]}.` : "Déplacement annulé.",
        onDragCancel: () => "Déplacement annulé.",
    };

    return (
        <>
            <div className="lg:hidden">
                <div role="tablist" aria-label="Statut des corvées" className="mb-4 flex gap-1 rounded-xl bg-surface-muted p-1">
                    {CHORE_STATUSES.map((status) => {
                        const active = mobileTab === status;
                        return (
                            <button
                                key={status}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setMobileTab(status)}
                                className={`flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[9px] px-1.5 text-[13px] font-semibold
                                    ${active ? "bg-white text-ink shadow-[0_1px_1.5px_rgba(0,0,0,0.08)]" : "text-ink-soft"}`}
                            >
                                <span className={`size-[7px] rounded-full ${STATUS_DOT[status]}`} aria-hidden />
                                {STATUS_LABEL[status]}
                                <span className="text-[11.5px] font-bold text-ink-faint">{columns[status].length}</span>
                            </button>
                        );
                    })}
                </div>
                <ul role="tabpanel" className="flex flex-col gap-3">
                    {columns[mobileTab].map((chore) => (
                        <li key={chore.id}>{card(chore)}</li>
                    ))}
                </ul>
            </div>

            <DndContext
                sensors={sensors}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={() => setDragged(null)}
                accessibility={{
                    announcements,
                    screenReaderInstructions: {
                        draggable: "Appuyez sur Espace pour saisir la corvée, utilisez les flèches pour changer de colonne, puis Espace pour la déposer ou Échap pour annuler.",
                    },
                }}
            >
                <div className="hidden grid-cols-3 items-start gap-5 lg:grid">
                    {CHORE_STATUSES.map((status) => (
                        <DroppableColumn key={status} status={status}>
                            <header className="flex items-center justify-between px-1 pb-1 pt-0.5">
                                <h2 className="flex items-center gap-2">
                                    <span className={`size-[9px] rounded-full ${STATUS_DOT[status]}`} aria-hidden />
                                    <span className="font-display text-[14.5px] font-extrabold text-ink">{STATUS_LABEL[status]}</span>
                                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-ink-faint">
                                        {columns[status].length}
                                    </span>
                                </h2>
                                {canEdit && (
                                    <button
                                        type="button"
                                        aria-label={`Ajouter une corvée « ${STATUS_LABEL[status]} »`}
                                        onClick={() => onAddIn(status)}
                                        className="flex size-7.5 cursor-pointer items-center justify-center rounded-lg text-lg text-ink-faint hover:bg-white hover:text-ink"
                                    >
                                        +
                                    </button>
                                )}
                            </header>

                            {/* La colonne défile seule : le bouton « + » de son en-tête reste visible quand les corvées s’accumulent. */}
                            <ul className={COLUMN_LIST}>
                                {columns[status].map((chore) => (
                                    <DraggableCard key={chore.id} chore={chore} disabled={!canMove(chore)}>
                                        {card(chore)}
                                    </DraggableCard>
                                ))}
                            </ul>
                        </DroppableColumn>
                    ))}
                </div>

                <DragOverlay>
                    {dragged && <div className="rotate-2 cursor-grabbing rounded-[14px] shadow-lg">{card(dragged)}</div>}
                </DragOverlay>
            </DndContext>
        </>
    );
}
