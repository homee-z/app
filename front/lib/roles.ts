import type { HouseholdRole } from "@/types/household-types";

export const ROLE_LABEL: Record<HouseholdRole, string> = {
    admin: "Admin",
    member: "Membre",
    guest: "Invité",
};

// Pages privées du foyer : un invité ne les voit pas (ni dans la nav, ni par l'URL).
export const MEMBERS_ONLY_PATHS = ["/budget", "/chat", "/rappels"];

export const isMembersOnlyPath = (pathname: string) =>
    MEMBERS_ONLY_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
