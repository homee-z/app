"use client";

import { useState } from "react";
import { ResponsivePanel } from "@/components/ui/ResponsivePanel";
import { CheckboxList, type CheckboxOption } from "./CheckboxList";

type CheckboxMenuProps = {
    open: boolean;
    onClose: () => void;
    title: string;
    options: CheckboxOption[];
    selected: string[];
    onApply: (values: string[]) => void;
};

export function CheckboxMenu(props: CheckboxMenuProps) {
    if (!props.open) return null;
    return <CheckboxMenuBody {...props} />;
}

function CheckboxMenuBody({ open, onClose, title, options, selected, onApply }: CheckboxMenuProps) {
    const [draft, setDraft] = useState(selected);

    const toggle = (value: string) =>
        setDraft((d) => (d.includes(value) ? d.filter((v) => v !== value) : [...d, value]));

    const apply = () => {
        onApply(draft);
        onClose();
    };

    const clear = () => {
        onApply([]);
        onClose();
    };

    return (
        <ResponsivePanel
            open={open}
            onClose={onClose}
            title={title}
            className="ds-md:left-0 ds-md:w-60"
        >
            <CheckboxList label={title} options={options} selected={draft} onToggle={toggle} />
            <div className="flex items-center justify-between px-3 pt-3 pb-4 ds-md:pb-1.5">
                <button
                    type="button"
                    onClick={clear}
                    className="py-1 text-sm font-semibold text-ink-600 hover:text-ink-900"
                >
                    Effacer
                </button>
                <button
                    type="button"
                    onClick={apply}
                    className="py-1 text-sm font-semibold text-orange-600 hover:text-orange-500"
                >
                    Appliquer
                </button>
            </div>
        </ResponsivePanel>
    );
}