import { request } from "@/lib/api/api.client";
import { fetchWithOfflineCache } from "@/lib/offline/offline-sync";
import { ShoppingList } from "@/types/shopping-list-types";

const base = (householdId: string) => `/households/${householdId}/shopping-lists`;

export const listShoppingLists = (householdId: string) =>
  fetchWithOfflineCache<ShoppingList[]>(
    `shopping-lists:${householdId}`,
    base(householdId),
  ).then((res) => res.data);

export const getShoppingList = (householdId: string, id: string) =>
  fetchWithOfflineCache<ShoppingList>(
    `shopping-list:${householdId}:${id}`,
    `${base(householdId)}/${id}`,
  ).then((res) => res.data);

export const createShoppingList = (householdId: string, name: string) =>
  request<ShoppingList>(base(householdId), {
    method: 'POST',
    body: JSON.stringify({ name }),
  });

export const renameShoppingList = (householdId: string, id: string, name: string) =>
  request<ShoppingList>(`${base(householdId)}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  });

export const linkShoppingListToChore = (householdId: string, id: string, choreId: string) =>
  request<ShoppingList>(`${base(householdId)}/${id}/chore`, {
    method: 'PATCH',
    body: JSON.stringify({ choreId }),
  });

export const deleteShoppingList = (householdId: string, id: string) =>
  request<null>(`${base(householdId)}/${id}`, { method: 'DELETE' });