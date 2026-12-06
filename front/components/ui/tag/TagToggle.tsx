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
                cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand
                disabled:cursor-not-allowed disabled:border-line-soft disabled:bg-line-soft disabled:text-ink-faint
                ${
                    selected
                    ? "border-brand bg-brand-pale text-brand"
                    : "border-line bg-white text-ink-muted enabled:hover:border-ink"
                }`
            }
        >
            {children}
        </button>
    );
}