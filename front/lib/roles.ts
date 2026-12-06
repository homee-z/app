import type { HouseholdRole } from "@/types/household-types";

export const ROLE_LABEL: Record<HouseholdRole, string> = {
    admin: "Admin",
    member: "Membre",
    guest: "Invité",
};