import type { ReactNode } from "react";
import { Check } from "lucide-react";

export type CheckboxOption = {
    value: string;
    label: string;
    count?: number;
    leading?: ReactNode;
};

type CheckboxListProps = {
    label: string;
    options: CheckboxOption[];
    selected: string[];
    onToggle: (value: string) => void;
};

export function CheckboxList({ label, options, selected, onToggle }: CheckboxListProps) {
    return (
        <ul role="group" aria-label={label} className="flex flex-col gap-0.5">
            {options.map((option) => {
                const checked = selected.includes(option.value);

                return (
                    <li key={option.value}>
                        <label
                            className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-sand-50 ${
                                checked ? "bg-sand-50" : ""
                            }`}
                        >
                            <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => onToggle(option.value)}
                                className="peer sr-only"
                            />
                            <span
                                aria-hidden
                                className={`flex size-5 shrink-0 items-center justify-center rounded-md text-white ring-[1.5px] ring-inset peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-orange-500 ${
                                    checked
                                        ? "bg-orange-500 ring-orange-500"
                                        : "bg-white ring-sand-300"
                                }`}
                            >
                                {checked && <Check className="size-3.5" strokeWidth={3} />}
                            </span>
                            {option.leading}
                            <span className="flex-1 text-ink-900">{option.label}</span>
                            {option.count !== undefined && (
                                <span className="text-ink-600">{option.count}</span>
                            )}
                        </label>
                    </li>
                );
            })}
        </ul>
    );
}