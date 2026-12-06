"use client";

import { useCallback, useRef, useState } from "react";
import { useDismiss } from "@/hooks/useDismiss";
import { CheckboxMenu } from "./CheckboxMenu";
import type { CheckboxOption } from "./CheckboxList";
import { FilterChip } from "./FilterChip";

type CheckboxFilterProps = {
    label: string;
    options: CheckboxOption[];
    selected: string[];
    onChange: (values: string[]) => void;
    maxNames?: number;
};

export function CheckboxFilter({
    label,
    options,
    selected,
    onChange,
    maxNames = 1,
}: CheckboxFilterProps) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const close = useCallback(() => setOpen(false), []);

    useDismiss(rootRef, open, close);

    const names = options.filter((o) => selected.includes(o.value)).map((o) => o.label);
    const valueLabel = names.length <= maxNames ? names.join(", ") : String(names.length);

    return (
        <div ref={rootRef} className="relative">
            <FilterChip
                label={label}
                valueLabel={valueLabel}
                active={selected.length > 0}
                open={open}
                onClick={() => setOpen((o) => !o)}
                onClear={() => onChange([])}
            />
            <CheckboxMenu
                open={open}
                onClose={close}
                title={label}
                options={options}
                selected={selected}
                onApply={onChange}
            />
        </div>
    );
}