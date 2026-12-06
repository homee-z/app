import { Search, X } from "lucide-react";

const TONE = {
    sand: "bg-surface",
    white: "bg-white",
} as const;

type SearchInputProps = {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    tone?: keyof typeof TONE;
    className?: string;
};

export function SearchInput({
    value,
    onChange,
    placeholder = "Rechercher une corvée…",
    tone = "sand",
    className = "",
}: SearchInputProps) {
    const active = value !== "";

    return (
        <div
            className={`flex h-10 items-center gap-2 rounded-[10px] px-3.5 ring-[1.5px] ring-inset focus-within:ring-brand ${TONE[tone]} ${
                active ? "ring-brand" : "ring-line"
            } ${className}`}
        >
            <Search className="size-4 shrink-0 text-ink-muted" aria-hidden />
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                aria-label={placeholder}
                className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint"
            />
            {active && (
                <button
                    type="button"
                    onClick={() => onChange("")}
                    aria-label="Effacer la recherche"
                    className="flex size-5 shrink-0 items-center justify-center rounded-full text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
                >
                    <X className="size-4" />
                </button>
            )}
        </div>
    );
}