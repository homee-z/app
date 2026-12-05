"use client";

type TagToggleProps = {
    selected: boolean;
    onToggle: () => void;
    disabled?: boolean;
    children: React.ReactNode;
};

export function TagToggle({ selected, onToggle, disabled = false, children }: TagToggleProps) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            onClick={onToggle}
            className={
                `inline-flex items-center rounded-lg border px-3 py-1.5 text-[12.5px] font-semibold
                cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500
                disabled:cursor-not-allowed disabled:border-sand-100 disabled:bg-sand-100 disabled:text-ink-300
                ${
                    selected
                    ? "border-orange-500 bg-orange-50 text-orange-500"
                    : "border-sand-300 bg-white text-ink-600 enabled:hover:border-ink-900"
                }`
            }
        >
            {children}
        </button>
    );
}