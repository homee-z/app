"use client";

import { Avatar } from "@/components/ui/avatar/Avatar";
import type { Member } from "@/types/household-types";

type MemberChipsProps = {
    members: Member[];
    value: string | null;
    onChange: (id: string) => void;
    currentUserId?: string;
    disabled?: boolean;
    label: string; // pour les lecteurs d'écran : « Assigné à »
};

export function MemberChips({
    members, value, onChange, currentUserId, disabled = false, label,
}: MemberChipsProps) {
    return (
        <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
            {members.map((m) => {
                const selected = m.id === value;
                return (
                    <button
                        key={m.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={disabled}
                        onClick={() => onChange(m.id)}
                        className={
                            `inline-flex cursor-pointer items-center gap-2 rounded-full border-[1.5px] py-1 pl-1 pr-3 text-sm font-semibold text-ink
                            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand
                            disabled:cursor-not-allowed disabled:border-line disabled:bg-surface disabled:text-ink-faint
                            ${
                                selected
                                ? "border-brand bg-brand-pale"
                                : "border-line bg-white enabled:hover:border-ink"
                            }`
                        }
                    >
                        <Avatar firstName={m.firstName} size={20} isMe={m.id === currentUserId} />
                        {m.firstName}
                    </button>
                );
            })}
        </div>
    );
}