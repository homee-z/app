import { Search, X } from "lucide-react";

const TONE = {
    sand: "bg-sand-50",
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
            className={`flex h-10 items-center gap-2 rounded-[10px] px-3.5 ring-[1.5px] ring-inset focus-within:ring-orange-500 ${TONE[tone]} ${
                active ? "ring-orange-500" : "ring-sand-300"
            } ${className}`}
        >
            <Search className="size-4 shrink-0 text-ink-600" aria-hidden />
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                aria-label={placeholder}
                className="min-w-0 flex-1 bg-transparent text-sm text-ink-900 outline-none placeholder:text-ink-300"
            />
            {active && (
                <button
                    type="button"
                    onClick={() => onChange("")}
                    aria-label="Effacer la recherche"
                    className="flex size-5 shrink-0 items-center justify-center rounded-full text-ink-600 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-orange-500"
                >
                    <X className="size-4" />
                </button>
            )}
        </div>
    );
}