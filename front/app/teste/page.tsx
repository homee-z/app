"use client";

import { useState } from "react";
import { DateRangePicker } from "@/components/ui/date/DateRangePicker";
import type { DateRange } from "@/hooks/useFilters";

export default function TestDatePage() {
    const [a, setA] = useState<DateRange | null>(null);
    const [b, setB] = useState<DateRange | null>({ from: "2026-09-28", to: "2026-10-04" });

    return (
        <main className="max-w-xs space-y-8 p-8">
            <section>
                <DateRangePicker label="Période" value={a} onChange={setA} />
                <pre className="mt-2 text-xs text-ink-400">{JSON.stringify(a)}</pre>
            </section>

            <section>
                <DateRangePicker label="Période" value={b} onChange={setB} />
            </section>

            <section>
                <DateRangePicker
                    label="Période"
                    value={{ from: "2026-10-04", to: "2026-09-28" }}
                    onChange={() => {}}
                    error="La date de fin doit être après la date de début."
                />
            </section>

            <section>
                <DateRangePicker label="Période" value={b} onChange={() => {}} disabled />
            </section>
        </main>
    );
}