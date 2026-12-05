"use client";

import { useState } from "react";
import { CheckboxFilter } from "@/components/ui/filters/CheckboxFilter";
import type { CheckboxOption } from "@/components/ui/filters/CheckboxList";
import { FilterChip } from "@/components/ui//filters/FilterChip";
import { SearchInput } from "@/components/ui//filters/SearchInput";
import { ViewSwitch } from "@/components/ui//filters/ViewSwitch";
import { STATUS_LABEL } from "@/lib/task.status";
import type { TaskStatus } from "@/hooks/useFilters";

const MEMBER_OPTIONS: CheckboxOption[] = [
    { value: "1", label: "Léa" },
    { value: "2", label: "Tom" },
    { value: "3", label: "Sam" },
    { value: "4", label: "Inès" },
];

const STATUS_COUNTS: Record<TaskStatus, number> = {
    todo: 9,
    inProgress: 4,
    done: 12,
    late: 2,
};

const STATUS_OPTIONS: CheckboxOption[] = (Object.keys(STATUS_LABEL) as TaskStatus[]).map(
    (status) => ({
        value: status,
        label: STATUS_LABEL[status],
        count: STATUS_COUNTS[status],
    }),
);

const VIEWS = [
    { value: "week", label: "Semaine" },
    { value: "month", label: "Mois" },
    { value: "list", label: "Liste" },
];


function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="flex flex-col gap-3">
            <h2 className="text-xs font-semibold tracking-wide text-ink-600 uppercase">{title}</h2>
            {children}
        </section>
    );
}

export default function TestFilterUiPage() {
    const [search, setSearch] = useState("");
    const [memberIds, setMemberIds] = useState<string[]>([]);
    const [statuses, setStatuses] = useState<string[]>([]);
    const [view, setView] = useState("week");
    const [tag, setTag] = useState("all");
    const [category, setCategory] = useState("all");
    const [chipOpen, setChipOpen] = useState(false);

    return (
        <main className="mx-auto flex max-w-3xl flex-col gap-10 p-6">
            <Section title="SearchInput (sand + white)">
                <SearchInput value={search} onChange={setSearch} className="max-w-[270px]" />
                <div className="rounded-2xl bg-sand-50 p-3">
                    <SearchInput value={search} onChange={setSearch} tone="white" />
                </div>
            </Section>

            <Section title="FilterChip (inactif / actif / ouvert / sans croix)">
                <div className="flex flex-wrap items-center gap-3">
                    <FilterChip label="Période" onClick={() => {}} />
                    <FilterChip
                        label="Membre"
                        valueLabel="Léa, Tom"
                        active
                        onClick={() => {}}
                        onClear={() => {}}
                    />
                    <FilterChip
                        label="Statut"
                        valueLabel="2"
                        active
                        open
                        onClick={() => {}}
                        onClear={() => {}}
                    />
                    <FilterChip
                        label="Cliquable"
                        active={chipOpen}
                        open={chipOpen}
                        onClick={() => setChipOpen((o) => !o)}
                    />
                </div>
            </Section>

            <Section title="CheckboxFilter (menu desktop / feuille mobile)">
                <div className="flex flex-wrap items-center gap-3">
                    <CheckboxFilter
                        label="Membre"
                        options={MEMBER_OPTIONS}
                        selected={memberIds}
                        onChange={setMemberIds}
                        maxNames={2}
                    />
                    <CheckboxFilter
                        label="Statut"
                        options={STATUS_OPTIONS}
                        selected={statuses}
                        onChange={setStatuses}
                        maxNames={1}
                    />
                </div>
                <p className="text-sm text-ink-600">
                    Membres : {JSON.stringify(memberIds)} · Statuts : {JSON.stringify(statuses)}
                </p>
            </Section>

            <Section title="ViewSwitch">
                <ViewSwitch
                    label="Vue"
                    options={VIEWS}
                    value={view}
                    onChange={setView}
                    className="self-start"
                />
                <p className="text-sm text-ink-600">Vue : {view}</p>
            </Section>
        </main>
    );
}