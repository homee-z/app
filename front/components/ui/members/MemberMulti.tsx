"use client";

import { useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar/Avatar";
import { useDismiss } from "@/hooks/useDismiss";
import { ROLE_LABEL } from "@/lib/roles";
import type { Member } from "@/types/household-types";
import { MemberOption }  from "./MemberOption";

type MemberMultiProps = {
    members: Member[];
    value: string[];
    onChange: (ids: string[]) => void;
    currentUserId?: string;
    label: string;
    disabled?: boolean;
};

export function MemberMulti({ members, value, onChange, currentUserId, label, disabled = false }: MemberMultiProps) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    useDismiss(rootRef, open, () => setOpen(false));

    const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

    const selectedMembers = members.filter((m) => value.includes(m.id));
    const count = selectedMembers.length;

    return (
        <div>
            <div ref={rootRef} className="relative">
                <div className={`flex min-h-11 flex-wrap items-center gap-1.5 rounded-[10px] border-[1.5px] bg-surface px-2 py-1.5 ${open ? "border-brand" : "border-line"}`}>
                    {selectedMembers.map((m) => (
                        <span key={m.id} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white py-0.5 pl-0.5 pr-2 text-sm font-semibold text-ink">
                        <Avatar firstName={m.firstName} size={20} isMe={m.id === currentUserId} />
                        {m.firstName}
                        {!disabled && (
                            <button type="button" aria-label={`Retirer ${m.firstName}`} onClick={() => toggle(m.id)} className="cursor-pointer">
                            <X className="size-3.5 text-ink-soft" />
                            </button>
                        )}
                        </span>
                    ))}

                    <button
                        type="button"
                        disabled={disabled}
                        aria-haspopup="listbox"
                        aria-expanded={open}
                        aria-label={`${label} : ajouter un membre`}
                        onClick={() => setOpen((o) => !o)}
                        className="flex flex-1 cursor-pointer items-center justify-between px-1 text-sm text-ink-faint disabled:cursor-not-allowed"
                    >
                        <span>Ajouter…</span>
                        <ChevronDown className={`size-4 ${open ? "text-brand" : "text-ink-soft"}`} />
                    </button>
                </div>

                {open && (
                    <div role="listbox" aria-multiselectable="true" aria-label={label}
                        className="absolute inset-x-0 z-10 mt-1.5 rounded-xl border border-line bg-white p-1.5 shadow-lg">
                        {members.map((m) => (
                            <MemberOption avatar={<Avatar firstName={m.firstName} size={26} isMe={m.id === currentUserId} />} key={m.id} title={`${m.firstName}${m.id === currentUserId ? " (moi)" : ""}`} subtitle={ROLE_LABEL[m.role]} selected={value.includes(m.id)} onSelect={() => toggle(m.id)}/>
                        ))}
                    </div>
                )}
            </div>

            <p className="mt-1.5 text-xs text-ink-soft">{`${count} membre${count > 1 ? "s" : ""} sélectionné${count > 1 ? "s" : ""}`}</p>
        </div>
    );
}
