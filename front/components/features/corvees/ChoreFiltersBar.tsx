"use client";

import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Avatar } from "@/components/ui/avatar/Avatar";
import { AvatarGroup } from "@/components/ui/avatar/AvatarGroup";
import { MemberOption } from "@/components/ui/members/MemberOption";
import { useDismiss } from "@/hooks/useDismiss";
import { ROLE_LABEL } from "@/lib/roles";
import type { ChoreFilters } from "@/lib/chores";
import type { Member } from "@/types/household-types";

type ChoreFiltersBarProps = {
    filters: ChoreFilters;
    members: Member[];
    tags: string[];
    currentUserId: string;
    onChange: (filters: ChoreFilters) => void;
};

const pill = (active: boolean) =>
    `inline-flex h-[34px] shrink-0 cursor-pointer items-center rounded-full border px-[13px] text-[12.5px] font-semibold
    focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand
    ${active ? "border-ink-strong bg-ink-strong text-white" : "border-line bg-white text-ink-muted hover:border-ink"}`;

export function ChoreFiltersBar({ filters, members, tags, currentUserId, onChange }: ChoreFiltersBarProps) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    useDismiss(rootRef, open, () => setOpen(false));

    const selected = members.find((member) => member.id === filters.memberId);
    const name = (member: Member) => `${member.firstName}${member.id === currentUserId ? " (moi)" : ""}`;

    const selectMember = (memberId: string | null) => {
        onChange({ ...filters, memberId });
        setOpen(false);
    };

    const toggleTag = (tag: string) =>
        onChange({
            ...filters,
            tags: filters.tags.includes(tag) ? filters.tags.filter((t) => t !== tag) : [...filters.tags, tag],
        });

    return (
        <div className="mb-5 flex items-center gap-2.5 lg:mb-6">
            <div ref={rootRef} className="relative shrink-0">
                <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    aria-label={`Filtrer par membre : ${selected ? name(selected) : "Tout le foyer"}`}
                    onClick={() => setOpen((o) => !o)}
                    className={`flex h-10 cursor-pointer items-center gap-2.5 rounded-full border bg-white pl-1.5 pr-3 lg:h-9.5
                        ${open ? "border-brand" : "border-line"}`}
                >
                    {selected ? (
                        <Avatar firstName={selected.firstName} size={26} isMe={selected.id === currentUserId} />
                    ) : (
                        <>
                            <span className="lg:hidden"><AvatarGroup members={members} max={3} size={26} currentUserId={currentUserId} /></span>
                            <span className="hidden lg:inline-flex"><AvatarGroup members={members} max={5} size={26} currentUserId={currentUserId} /></span>
                        </>
                    )}
                    <span className={`text-[13px] font-semibold text-ink-strong ${selected ? "" : "hidden lg:inline"}`}>
                        {selected ? name(selected) : "Tout le foyer"}
                    </span>
                    <ChevronDown size={14} strokeWidth={2.25} className="text-ink-soft" aria-hidden />
                </button>

                {open && (
                    <div role="listbox" aria-label="Filtrer par membre" className="absolute left-0 z-20 mt-1.5 w-64 rounded-xl border border-line bg-white p-1.5 shadow-lg">
                        <MemberOption
                            avatar={<Avatar variant="household" size={26} />}
                            title="Tout le foyer"
                            subtitle={`${members.length} membres`}
                            selected={filters.memberId === null}
                            onSelect={() => selectMember(null)}
                        />
                        {members.map((member) => (
                            <MemberOption
                                key={member.id}
                                avatar={<Avatar firstName={member.firstName} size={26} isMe={member.id === currentUserId} />}
                                title={name(member)}
                                subtitle={ROLE_LABEL[member.role]}
                                selected={filters.memberId === member.id}
                                onSelect={() => selectMember(member.id)}
                            />
                        ))}
                    </div>
                )}
            </div>

            <span className="hidden h-5.5 w-px shrink-0 bg-line lg:block" aria-hidden />

            <div role="group" aria-label="Filtrer par tag" className="-mr-5 flex min-w-0 gap-1.5 overflow-x-auto pr-5 lg:mr-0 lg:flex-wrap lg:overflow-visible lg:pr-0">
                <button type="button" aria-pressed={filters.tags.length === 0} onClick={() => onChange({ ...filters, tags: [] })} className={pill(filters.tags.length === 0)}>
                    <span className="lg:hidden">Tous</span>
                    <span className="hidden lg:inline">Tous les tags</span>
                </button>
                {tags.map((tag) => (
                    <button key={tag} type="button" aria-pressed={filters.tags.includes(tag)} onClick={() => toggleTag(tag)} className={pill(filters.tags.includes(tag))}>
                        {tag}
                    </button>
                ))}
            </div>
        </div>
    );
}
