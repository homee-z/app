type ViewSwitchProps<T extends string> = {
    label: string;
    options: { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
    className?: string;
};

export function ViewSwitch<T extends string>({
    label,
    options,
    value,
    onChange,
    className = "",
}: ViewSwitchProps<T>) {
    return (
        <div
            role="radiogroup"
            aria-label={label}
            className={`inline-flex rounded-xl bg-line-soft p-1 ${className}`}
        >
            {options.map((option) => {
                const selected = option.value === value;

                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => onChange(option.value)}
                        className={`h-8 rounded-lg px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-brand ${
                            selected
                                ? "bg-white text-ink shadow-sm"
                                : "text-ink-muted hover:text-ink"
                        }`}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}