import { request } from "@/lib/api/api.client";
import { ShoppingItem } from "@/types/shopping-item-types";

const base = (householdId: string, listId: string) =>
  `/households/${householdId}/shopping-lists/${listId}/items`;

export const listShoppingItems = (householdId: string, listId: string) =>
  request<ShoppingItem[]>(base(householdId, listId));

export const addShoppingItem = (
  householdId: string,
  listId: string,
  name: string,
  quantity?: string | null,
) =>
  request<ShoppingItem>(base(householdId, listId), {
    method: 'POST',
    body: JSON.stringify({ name, quantity }),
  });

export const updateShoppingItem = (
  householdId: string,
  listId: string,
  id: string,
  data: { name?: string; quantity?: string | null },
) =>
  request<ShoppingItem>(`${base(householdId, listId)}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });

export const toggleShoppingItemChecked = (householdId: string, listId: string, id: string) =>
  request<ShoppingItem>(`${base(householdId, listId)}/${id}/toggle`, {
    method: 'PATCH',
  });

export const deleteShoppingItem = (householdId: string, listId: string, id: string) =>
  request<null>(`${base(householdId, listId)}/${id}`, { method: 'DELETE' });