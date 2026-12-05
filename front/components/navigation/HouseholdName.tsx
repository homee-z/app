"use client";

import { useHousehold } from "@/hooks/useHousehold";

/**
 * PLACEHOLDER — sélecteur de foyer
 *
 * Affiche seulement le nom du foyer courant (celui du HouseholdProvider).
 * TODO (sélecteur de foyer) : remplacer ce composant par le sélecteur
 * (liste des foyers de l'utilisateur + changement de foyer actif).
 * Il est utilisé à deux endroits dans components/navigation/AppNav.tsx :
 * à côté de l'avatar sur desktop et en bas du menu burger sur mobile.
 * Garder la prop className pour conserver les styles de chaque emplacement.
 */
export function HouseholdName({ className = "" }: { className?: string }) {
    const household = useHousehold();

    return <span className={`text-[13.5px] text-ink-soft ${className}`}>{household.name}</span>;
}
