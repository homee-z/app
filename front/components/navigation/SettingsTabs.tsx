"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useHousehold } from "@/hooks/useHousehold";
import { listMyHouseholds } from "@/lib/api/households.api";

type Tab = "profil" | "securite" | "foyer";

const TABS: { id: Tab; label: string }[] = [
    { id: "profil", label: "Profil" },
    { id: "securite", label: "Sécurité" },
    { id: "foyer", label: "Foyer" },
];

const TAB = "pb-1.5 text-[13px] sm:text-[13.5px]";

// Onglets des paramètres. « Foyer » n'apparaît que pour un admin d'au moins un
// foyer actif : c'est la seule personne que /parametres/foyer laisse entrer.
export function SettingsTabs({ active }: { active: Tab }) {
    const household = useHousehold();
    const [isAdmin, setIsAdmin] = useState(active === "foyer" || household.role === "admin");

    useEffect(() => {
        if (active === "foyer") return;
        let cancelled = false;
        listMyHouseholds()
            .then((all) => {
                if (!cancelled) setIsAdmin(all.some((h) => h.status === "active" && h.role === "admin"));
            })
            // En cas d'erreur on garde la première estimation (rôle dans le foyer actuel).
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [active]);

    return (
        <nav aria-label="Paramètres" className="mt-1 flex gap-[18px] sm:gap-5">
            {TABS.filter((t) => t.id !== "foyer" || isAdmin).map((t) =>
                t.id === active ? (
                    <span key={t.id} aria-current="page" className={`${TAB} border-b-2 border-brand font-bold text-brand`}>
                        {t.label}
                    </span>
                ) : (
                    <Link key={t.id} href={`/parametres/${t.id}`} className={`${TAB} font-semibold text-ink-faint`}>
                        {t.label}
                    </Link>
                ),
            )}
        </nav>
    );
}
