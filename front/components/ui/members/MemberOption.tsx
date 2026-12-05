import { Check } from "lucide-react";
import { type ReactNode } from "react";


export function MemberOption({ avatar, title, subtitle, selected, onSelect }: {
    avatar: ReactNode; title: string; subtitle: string; selected: boolean; onSelect: () => void;
}) {
    return (
        <button
            type="button"
            role="option"
            aria-selected={selected}
            onClick={onSelect}
            className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-left ${selected ? "bg-brand-pale" : "hover:bg-surface"}`}
        >
        {avatar}
        <span className="flex-1">
            <span className="block text-sm font-semibold text-ink">{title}</span>
            <span className="block text-xs text-ink-soft">{subtitle}</span>
        </span>
            {selected && <Check className="size-4 text-brand" />}
        </button>
    );
}