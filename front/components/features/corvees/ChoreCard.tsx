"use client";

import type { ReactNode } from "react";
import { Bell, Calendar, RotateCcw } from "lucide-react";
import { Avatar } from "@/components/ui/avatar/Avatar";
import { TagBadge } from "@/components/ui/tag/TagBadge";
import { dueLabel, NEXT_STATUS_ACTION, type DueLabel } from "@/lib/chores";
import type { Chore } from "@/types/chore-types";

const DUE_TONE: Record<DueLabel["tone"], string> = {
    late: "text-danger",
    soon: "text-brand",
    default: "text-ink-strong",
    done: "text-ink-subtle",
};

type ChoreCardProps = {
    chore: Chore;
    assigneeName: string;
    isMe: boolean;
    hasReminder: boolean;
    canEdit: boolean;
    canChangeStatus: boolean;
    onOpen: (chore: Chore) => void;
    onAdvance: (chore: Chore) => void;
};

export function ChoreCard({ chore, assigneeName, isMe, hasReminder, canEdit, canChangeStatus, onOpen, onAdvance }: ChoreCardProps) {
    const due = dueLabel(chore);
    const action = NEXT_STATUS_ACTION[chore.status];
    const isDone = chore.status === "done";

    const tags = chore.tags.length > 0 && (
        <span className="flex flex-wrap gap-1.5">
            {chore.tags.map((tag) => (
                <TagBadge key={tag}>{tag}</TagBadge>
            ))}
        </span>
    );

    const dueDate = (text: string, size: string) => (
        <span className={`inline-flex items-center gap-[5px] font-semibold ${size} ${DUE_TONE[due.tone]}`}>
            <Calendar size={13} strokeWidth={2.25} aria-hidden />
            {text}
        </span>
    );

    const openable = (children: ReactNode, className: string) =>
        canEdit ? (
            <button
                type="button"
                onClick={() => onOpen(chore)}
                aria-label={`Modifier « ${chore.name} »`}
                className={`cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${className}`}
            >
                {children}
            </button>
        ) : (
            <div className={className}>{children}</div>
        );

    return (
        <article>
            {openable(
                <>
                    {tags}
                    <span className={`block text-[14.5px] font-semibold ${isDone ? "text-ink-subtle line-through" : "text-ink-strong"}`}>
                        {chore.name}
                    </span>
                    <span className="flex w-full items-center justify-between">
                        <span className="flex items-center gap-2.5">
                            {dueDate(due.text, "text-xs")}
                            {hasReminder && <Bell size={13} strokeWidth={2} className="text-ink-faint" aria-label="Rappel activé" />}
                        </span>
                        <span className="flex items-center gap-1.5 text-xs text-ink-soft">
                            {assigneeName}
                            <Avatar firstName={assigneeName} size={26} isMe={isMe} />
                        </span>
                    </span>
                </>,
                "hidden w-full flex-col gap-2.5 rounded-[14px] bg-white p-3.5 shadow-[0_1px_1px_rgba(32,36,27,0.06)] lg:flex",
            )}

            <div className="flex flex-col gap-2.5 rounded-2xl bg-white px-3.5 pb-3 pt-3.5 shadow-[0_1px_1px_rgba(32,36,27,0.06)] lg:hidden">
                {openable(
                    <>
                        <span className="flex flex-col gap-1.5">
                            {tags}
                            <span className={`block text-[15px] font-semibold ${isDone ? "text-ink-subtle line-through" : "text-ink-strong"}`}>
                                {chore.name}
                            </span>
                        </span>
                        <Avatar firstName={assigneeName} size={28} isMe={isMe} />
                    </>,
                    "flex w-full items-start justify-between gap-3",
                )}

                <div className="flex items-center justify-between border-t border-skeleton pt-2.5">
                    <span className="flex items-center gap-2.5">
                        {dueDate(due.short, "text-[12.5px]")}
                        <span className="text-[12.5px] text-ink-faint">{assigneeName}</span>
                    </span>
                    {canChangeStatus && (
                        <button
                            type="button"
                            onClick={() => onAdvance(chore)}
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border border-line bg-white px-3 text-[12.5px] font-bold text-ink-strong hover:bg-surface"
                        >
                            {isDone && <RotateCcw size={12} strokeWidth={2.5} aria-hidden />}
                            {action.label}
                        </button>
                    )}
                </div>
            </div>
        </article>
    );
}
