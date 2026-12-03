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
            className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-left ${selected ? "bg-orange-50" : "hover:bg-sand-50"}`}
        >
        {avatar}
        <span className="flex-1">
            <span className="block text-sm font-semibold text-ink-900">{title}</span>
            <span className="block text-xs text-ink-400">{subtitle}</span>
        </span>
            {selected && <Check className="size-4 text-orange-500" />}
        </button>
    );
}