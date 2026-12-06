"use client";

import { useHousehold } from "@/hooks/useHousehold";

export function HouseholdName({ className = "" }: { className?: string }) {
    const household = useHousehold();

    return <span className={`text-[13.5px] text-ink-soft ${className}`}>{household.name}</span>;
}
