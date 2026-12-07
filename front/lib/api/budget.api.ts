import { request } from "@/lib/api/api.client";
import { fetchWithOfflineCache } from "@/lib/offline/offline-sync";
import { BudgetEntry } from "@/types/budget-entry-types";

const base = (householdId: string) => `/households/${householdId}/budget-entries`;

export const listBudgetEntries = (householdId: string) =>
  fetchWithOfflineCache<BudgetEntry[]>(`budget:${householdId}`, base(householdId)).then(
    (res) => res.data,
  );

export interface CreateBudgetEntryInput {
  label: string;
  amount: number;
  category?: string;
  date: string;
}

export const createBudgetEntry = (householdId: string, input: CreateBudgetEntryInput) =>
  request<BudgetEntry>(base(householdId), {
    method: 'POST',
    body: JSON.stringify(input),
  });

export interface UpdateBudgetEntryInput {
  label?: string;
  amount?: number;
  category?: string | null;
  date?: string;
}

export const updateBudgetEntry = (householdId: string, entryId: string, input: UpdateBudgetEntryInput) =>
  request<BudgetEntry>(`${base(householdId)}/${entryId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });

export const deleteBudgetEntry = (householdId: string, entryId: string) =>
  request<null>(`${base(householdId)}/${entryId}`, { method: 'DELETE' });