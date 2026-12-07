import { request } from "@/lib/api/api.client";
import { fetchWithOfflineCache, mutateWithOfflineQueue } from "@/lib/offline/offline-sync";
import type { Chore, ChoreStatus, CreateChoreInput, UpdateChoreInput } from "@/types/chore-types";

const base = (householdId: string) => `/households/${householdId}/chores`;

export const choresStreamPath = (householdId: string) => `${base(householdId)}/stream`;

export const listChores = (householdId: string): Promise<Chore[]> => {
    return fetchWithOfflineCache<Chore[]>(`chores:${householdId}`, base(householdId)).then(
        (res) => res.data,
    );
};

export const createChore = (householdId: string, input: CreateChoreInput): Promise<Chore> => {
    return request<Chore>(base(householdId), { method: 'POST', body: JSON.stringify(input)});
};

export const updateChore = (householdId: string, choreId: string, input: UpdateChoreInput): Promise<Chore> => {
    return request<Chore>(`${base(householdId)}/${choreId}`, { method: 'PATCH', body: JSON.stringify(input)});
};

export const updateChoreStatus = async (
    householdId: string,
    choreId: string,
    status: ChoreStatus,
): Promise<Chore | null> => {
    const res = await mutateWithOfflineQueue<Chore>(
        `${base(householdId)}/${choreId}/status`,
        {
            method: 'PATCH',
            body: { status },
            label: 'Statut de corvée',
        },
    );
    return res.queued ? null : res.data;
};

export const deleteChore = (householdId: string, choreId: string): Promise<null> => {
    return request<null>(`${base(householdId)}/${choreId}`, { method: 'DELETE'});
};
