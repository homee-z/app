import { request } from "@/lib/api/api.client";
import type { Chore, ChoreStatus, CreateChoreInput, UpdateChoreInput } from "@/types/chore-types";

const base = (householdId: string) => `/households/${householdId}/chores`;

export const choresStreamPath = (householdId: string) => `${base(householdId)}/stream`;

export const listChores = (householdId: string): Promise<Chore[]> => {
    return request<Chore[]>(base(householdId), { method: 'GET'});
};

export const createChore = (householdId: string, input: CreateChoreInput): Promise<Chore> => {
    return request<Chore>(base(householdId), { method: 'POST', body: JSON.stringify(input)});
};

export const updateChore = (householdId: string, choreId: string, input: UpdateChoreInput): Promise<Chore> => {
    return request<Chore>(`${base(householdId)}/${choreId}`, { method: 'PATCH', body: JSON.stringify(input)});
};

export const updateChoreStatus = (householdId: string, choreId: string, status: ChoreStatus): Promise<Chore> => {
    return request<Chore>(`${base(householdId)}/${choreId}/status`, { method: 'PATCH', body: JSON.stringify({ status })});
};

export const deleteChore = (householdId: string, choreId: string): Promise<null> => {
    return request<null>(`${base(householdId)}/${choreId}`, { method: 'DELETE'});
};
