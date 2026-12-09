import { request } from "@/lib/api/api.client";
import { fetchWithOfflineCache, mutateWithOfflineQueue } from "@/lib/offline/offline-sync";
import { ShoppingItem } from "@/types/shopping-item-types";

const base = (householdId: string, listId: string) =>
  `/households/${householdId}/shopping-lists/${listId}/items`;

export const listShoppingItems = (householdId: string, listId: string) =>
  fetchWithOfflineCache<ShoppingItem[]>(
    `shopping-items:${householdId}:${listId}`,
    base(householdId, listId),
  ).then((res) => res.data);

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

export const toggleShoppingItemChecked = async (
  householdId: string,
  listId: string,
  id: string,
  isChecked?: boolean,
): Promise<ShoppingItem | null> => {
  const res = await mutateWithOfflineQueue<ShoppingItem>(
    `${base(householdId, listId)}/${id}/toggle`,
    {
      method: 'PATCH',
      ...(typeof isChecked === 'boolean' ? { body: { isChecked } } : {}),
      label: 'Article de courses',
    },
  );
  return res.queued ? null : res.data;
};

export const deleteShoppingItem = (householdId: string, listId: string, id: string) =>
  request<null>(`${base(householdId, listId)}/${id}`, { method: 'DELETE' });