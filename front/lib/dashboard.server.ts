import { cookies } from "next/headers";
import { ApiError, UnauthorizedError } from "@/lib/errors";
import type { DashboardData } from "@/lib/dashboard";
import type { Chore } from "@/types/chore-types";
import type { CalendarEvent } from "@/types/event-types";
import type { HouseholdMember } from "@/types/household-types";
import type { Reminder } from "@/types/reminder-types";

async function serverGet<T>(path: string, token: string): Promise<T> {
    const res = await fetch(`${process.env.API_URL}${path}`, {
        headers: { Cookie: `access_token=${token}` },
        cache: "no-store",
    });

    if (res.status === 401) throw new UnauthorizedError();
    if (!res.ok) throw new ApiError(res.status, `Erreur API : ${res.status}`);

    const json = await res.json();
    return json.data;
}

export async function loadDashboard(householdId: string, isGuest = false): Promise<DashboardData | null> {
    const token = (await cookies()).get("access_token")?.value;
    if (!token) return null;

    const base = `/households/${householdId}`;
    try {
        const [chores, events, reminders, members] = await Promise.all([
            serverGet<Chore[]>(`${base}/chores`, token),
            serverGet<CalendarEvent[]>(`${base}/events`, token),
            // Les rappels sont privés : un invité n'y a pas accès.
            isGuest ? Promise.resolve([] as Reminder[]) : serverGet<Reminder[]>(`${base}/reminders`, token),
            serverGet<HouseholdMember[]>(`${base}/members`, token),
        ]);
        return { chores, events, reminders, members };
    } catch {
        return null;
    }
}
