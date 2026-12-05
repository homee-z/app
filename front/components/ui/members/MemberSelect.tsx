"use client";

import { useRef, useState } from "react";
import { ChevronDown, Search, Lock } from "lucide-react";
import { Avatar } from "@/components/ui/avatar/Avatar";
import { useDismiss } from "@/hooks/useDismiss";
import { Member } from "@/types/household-types";
import { MemberOption } from "./MemberOption";
import { ROLE_LABEL } from "@/lib/roles"

export const ALL_HOUSEHOLD = "__all__";

type MemberSelectProps = {
    members: Member[];
    value: string | null; // un id, ALL_HOUSEHOLD, ou null = personne
    onChange: (value: string | null) => void;
    currentUserId?: string;
    label: string;
    disabled?: boolean;
};



export function MemberSelect({ members, value, onChange, currentUserId, label, disabled = false }: MemberSelectProps) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const rootRef = useRef<HTMLDivElement>(null);

    useDismiss(rootRef, open, () => setOpen(false));

    const select = (next: string | null) => {
        onChange(next);
        setOpen(false);
        setQuery("");
    };

    const showSearch = members.length >= 6;
    const filtered = members.filter((m) =>
        m.firstName.toLowerCase().includes(query.trim().toLowerCase()),
    );

    // Ce que le champ fermé affiche
    const selected = members.find((m) => m.id === value);
    const triggerAvatar = value === null ? <Avatar variant="unassigned" size={20} /> : value === ALL_HOUSEHOLD ? <Avatar variant="household" size={20} /> :
    <Avatar firstName={selected?.firstName} size={20} isMe={selected?.id === currentUserId} />;
    const triggerText = value === null ? "Personne" : value === ALL_HOUSEHOLD ? "Tout le foyer" : `${selected?.firstName ?? ""}${selected?.id === currentUserId ? " (moi)" : ""}`;

    return (
        <div ref={rootRef} className="relative">
            <button
                type="button"
                disabled={disabled}
                aria-label={`${label} : ${triggerText}`}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                className={`flex w-full cursor-pointer items-center gap-2 rounded-[10px] border-[1.5px] bg-sand-50 px-3.5 py-3 text-[14.5px] text-ink-900
                disabled:cursor-not-allowed disabled:bg-sand-100 disabled:text-ink-300
                ${open ? "border-orange-500" : "border-sand-300"}`}
            >
                {triggerAvatar}
                <span className="flex-1 text-left">{triggerText}</span>
                { disabled ? <Lock className="size-4 text-ink-300" /> : <ChevronDown className={`size-4 ${open ? "text-orange-500" : "text-ink-400"}`} /> }
            </button>

            {open && (
                <div role="listbox" aria-label={label}
                    className="absolute inset-x-0 z-10 mt-1.5 rounded-xl border border-sand-300 bg-white p-1.5 shadow-lg">
                    {
                        showSearch && (
                            <div className="mb-1 flex items-center gap-2 rounded-lg bg-sand-50 px-3 py-2">
                                <Search className="size-4 text-ink-300" />
                                <input
                                    autoFocus
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Rechercher un membre"
                                    className="w-full bg-transparent text-sm outline-none placeholder:text-ink-300"
                                />
                            </div>
                        )
                    }

                    <MemberOption
                        avatar={<Avatar variant="household" size={26} />}
                        title="Tout le foyer"
                        subtitle={`${members.length} membres`}
                        selected={value === ALL_HOUSEHOLD}
                        onSelect={() => select(ALL_HOUSEHOLD)}
                    />

                    {filtered.map((m) => (
                        <MemberOption
                            key={m.id}
                            avatar={<Avatar firstName={m.firstName} size={26} isMe={m.id === currentUserId} />}
                            title={`${m.firstName}${m.id === currentUserId ? " (moi)" : ""}`}
                            subtitle={ROLE_LABEL[m.role]}
                            selected={value === m.id}
                            onSelect={() => select(m.id)}
                        />
                    ))}

                    <MemberOption
                        avatar={<Avatar variant="unassigned" size={26} />}
                        title="Personne"
                        subtitle="Non assigné"
                        selected={value === null}
                        onSelect={() => select(null)}
                    />
                </div>
            )}
        </div>
    );
}