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
            className={`inline-flex rounded-xl bg-sand-100 p-1 ${className}`}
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
                        className={`h-8 rounded-lg px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-orange-500 ${
                            selected
                                ? "bg-white text-ink-900 shadow-sm"
                                : "text-ink-600 hover:text-ink-900"
                        }`}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}