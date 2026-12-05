import { ChevronDown, X } from "lucide-react";

type FilterChipProps = {
    label: string;
    valueLabel?: string;
    active?: boolean;
    open?: boolean;
    onClick: () => void;
    onClear?: () => void;
};

export function FilterChip({
    label,
    valueLabel,
    active = false,
    open = false,
    onClick,
    onClear,
}: FilterChipProps) {
    const showClear = active && !open && onClear !== undefined;
    const text = active && valueLabel ? `${label} : ${valueLabel}` : label;

    return (
        <div
            className={`inline-flex h-[35px] shrink-0 items-center rounded-full whitespace-nowrap ring-[1.5px] ring-inset ${
                active
                    ? "bg-orange-50 text-orange-600 ring-orange-500"
                    : "bg-white text-ink-900 ring-sand-300 hover:ring-ink-900"
            }`}
        >
            <button
                type="button"
                onClick={onClick}
                aria-haspopup="dialog"
                aria-expanded={open}
                className={`flex h-full items-center gap-1.5 rounded-full pl-3.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 ${
                    showClear ? "pr-1" : "pr-3"
                }`}
            >
                {text}
                {!showClear && <ChevronDown className="size-4" aria-hidden />}
            </button>
            {showClear && (
                <button
                    type="button"
                    onClick={onClear}
                    aria-label={`Retirer le filtre ${label}`}
                    className="mr-2.5 ml-0.5 flex size-5 items-center justify-center rounded-full hover:bg-orange-500/10 focus-visible:outline-2 focus-visible:outline-orange-500"
                >
                    <X className="size-3.5" />
                </button>
            )}
        </div>
    );
}