"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown } from "lucide-react";
import { useHousehold } from "@/hooks/useHousehold";
import { useDismiss } from "@/hooks/useDismiss";
import { listMyHouseholds, setDefaultHousehold } from "@/lib/api/households.api";
import { frenchError } from "@/lib/errors";
import type { Household } from "@/types/household-types";

const ROW = "flex w-full items-center gap-2 rounded-lg px-3.5 py-2 text-left text-[13.5px] font-semibold";

// Nom du foyer dans la barre de navigation. Un clic ouvre la liste des foyers
// de l'utilisateur pour passer de l'un à l'autre.
export function HouseholdName({ className = "" }: { className?: string }) {
    const household = useHousehold();
    const router = useRouter();
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState<Household[] | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const ref = useRef<HTMLDivElement>(null);
    const close = useCallback(() => setOpen(false), []);
    useDismiss(ref, open, close);

    const toggle = async () => {
        if (open) return close();
        setOpen(true);
        setError(null);
        try {
            const all = await listMyHouseholds();
            setItems(all.filter((h) => h.status === "active"));
        } catch (e) {
            setError(frenchError(e));
            setItems([]);
        }
    };

    const choose = async (h: Household) => {
        if (h.id === household.id) return close();
        setBusyId(h.id);
        setError(null);
        try {
            await setDefaultHousehold(h.id);
            close();
            // Une page de détail (ex. /courses/<id>) appartient à l'ancien foyer :
            // on revient à la racine de la section.
            const section = `/${pathname.split("/")[1] ?? ""}`;
            if (section !== pathname) router.push(section);
            router.refresh();
        } catch (e) {
            setError(frenchError(e));
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                aria-label={`Foyer : ${household.name}. Changer de foyer`}
                aria-haspopup="true"
                aria-expanded={open}
                aria-controls="household-switcher"
                onClick={toggle}
                className={`flex items-center gap-1 rounded-lg text-[13.5px] text-ink-soft ${className}`}
            >
                <span className="max-w-40 truncate">{household.name}</span>
                <ChevronDown size={14} aria-hidden className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
                <div
                    id="household-switcher"
                    className="absolute top-full left-0 ds-md:left-auto ds-md:right-0 z-50 mt-1 flex w-60 flex-col gap-0.5 border border-line bg-white p-2.5"
                >
                    <p className="px-3.5 pt-1 pb-1.5 text-xs font-bold text-ink-muted">Mes foyers</p>

                    {items === null && <p className="px-3.5 py-2 text-[13px] text-ink-muted">Chargement…</p>}

                    {items?.map((h) => {
                        const current = h.id === household.id;
                        return (
                            <button
                                key={h.id}
                                type="button"
                                aria-current={current ? "true" : undefined}
                                disabled={busyId !== null}
                                onClick={() => choose(h)}
                                className={`${ROW} ${current ? "bg-brand-pale text-brand" : "text-ink-soft"} disabled:cursor-wait`}
                            >
                                <span className="min-w-0 flex-1 truncate">{h.name}</span>
                                {current && <Check size={14} aria-hidden className="shrink-0" />}
                                {busyId === h.id && <span className="text-xs text-ink-muted">…</span>}
                            </button>
                        );
                    })}

                    {error && (
                        <p role="alert" className="px-3.5 py-1 text-[13px] text-danger">
                            {error}
                        </p>
                    )}

                    <div className="mt-1 border-t border-line pt-1">
                        <Link href="/foyer?ajouter=1" onClick={close} className={`${ROW} text-brand`}>
                            Créer ou rejoindre un foyer
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
}
