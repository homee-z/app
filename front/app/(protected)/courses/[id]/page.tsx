"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useHousehold } from "@/hooks/useHousehold";
import { getShoppingList } from "@/lib/api/shopping-lists.api";
import {
  listShoppingItems,
  addShoppingItem,
  updateShoppingItem,
  toggleShoppingItemChecked,
  deleteShoppingItem,
} from "@/lib/api/shopping-items.api";
import type { ShoppingList } from "@/types/shopping-list-types";
import type { ShoppingItem } from "@/types/shopping-item-types";
import { frenchError } from "@/lib/errors";

const card = "rounded-[18px] bg-white p-5 lg:rounded-[20px] lg:p-7";

export default function ShoppingListDetailPage() {
  const params = useParams<{ id: string }>();
  const listId = params.id;
  const household = useHousehold();

  const [list, setList] = useState<ShoppingList | null>(null);
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editQuantity, setEditQuantity] = useState("");

  const load = useCallback(async () => {
    try {
      const [listDetails, allItems] = await Promise.all([
        getShoppingList(household.id, listId),
        listShoppingItems(household.id, listId),
      ]);
      setList(listDetails);
      setItems(allItems);
      setError(null);
    } catch (err) {
      setError(frenchError(err));
    } finally {
      setLoading(false);
    }
  }, [household.id, listId]);

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, [load]);

  async function run(key: string, action: () => Promise<unknown>) {
    setBusy(key);
    setError(null);
    try {
      await action();
      await load();
    } catch (err) {
      setError(frenchError(err));
    } finally {
      setBusy(null);
      setConfirmDelete(null);
    }
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    await run("add", () => addShoppingItem(household.id, listId, trimmed, quantity.trim() || null));
    setName("");
    setQuantity("");
  }

  async function handleEdit(id: string) {
    const trimmed = editName.trim();
    if (!trimmed) return;
    await run(id, () =>
      updateShoppingItem(household.id, listId, id, {
        name: trimmed,
        quantity: editQuantity.trim() || null,
      }),
    );
    setEditingId(null);
  }

  if (loading) {
    return <p className="px-5 py-12 text-[14px] text-[#8a8577]">Chargement…</p>;
  }

  if (!list) {
    return (
      <div className="min-h-screen bg-[#faf9f6] px-5 py-12">
        <p className="text-[14px] text-[#b23a3a]">{error ?? "Liste introuvable."}</p>
        <Link href="/courses" className="mt-3 inline-block text-[13.5px] font-bold text-[#c1622a]">
          ← Retour aux listes
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf9f6]">
      <main className="mx-auto flex w-full max-w-[640px] flex-col gap-[22px] px-5 pb-12 pt-7 lg:gap-7 lg:px-6 lg:pb-20 lg:pt-12">
        <div className="flex flex-col gap-1">
          <Link href="/courses" className="text-[13px] font-semibold text-[#8a8577]">
            ← Listes de courses
          </Link>
          <h1 className="font-display text-[21px] font-extrabold text-[#20241b] lg:text-[26px]">
            {list.name}
          </h1>
        </div>

        {error && (
          <p role="alert" className="rounded-[12px] border border-[#f0d9d9] bg-white px-4 py-3 text-[13px] text-[#b23a3a]">
            {error}
          </p>
        )}

        <section className={`${card} flex flex-col gap-3`}>
          <form className="flex flex-col gap-3 lg:flex-row" onSubmit={handleAdd}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              placeholder="Nom de l'item"
              aria-label="Nom de l'item"
              className="flex-1 rounded-[10px] border-[1.5px] border-[#e6e2da] bg-[#faf9f6] px-3.5 py-3 text-[14px] text-[#20241b] outline-none focus:border-[#c1622a] lg:text-[14.5px]"
            />
            <input
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              maxLength={50}
              placeholder="Quantité (optionnel)"
              aria-label="Quantité"
              className="rounded-[10px] border-[1.5px] border-[#e6e2da] bg-[#faf9f6] px-3.5 py-3 text-[14px] text-[#20241b] outline-none focus:border-[#c1622a] lg:w-[180px] lg:text-[14.5px]"
            />
            <button
              type="submit"
              disabled={busy === "add" || name.trim().length === 0}
              className="rounded-[12px] bg-[#c1622a] px-[22px] py-3 text-[14px] font-bold text-white hover:bg-[#93481a] disabled:opacity-50"
            >
              {busy === "add" ? "…" : "Ajouter un item"}
            </button>
          </form>
        </section>

        {items.length === 0 ? (
          <section className={`${card} flex flex-col items-center gap-3 py-10 text-center`}>
            <p className="text-[14px] text-[#8a8577]">Cette liste est vide</p>
          </section>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center gap-3 rounded-[14px] bg-white p-4 lg:px-5 lg:py-4"
              >
                {editingId === item.id ? (
                  <form
                    className="flex flex-1 flex-wrap gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleEdit(item.id);
                    }}
                  >
                    <input
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      maxLength={100}
                      aria-label="Nom de l'item"
                      className="flex-1 rounded-[10px] border-[1.5px] border-[#e6e2da] bg-[#faf9f6] px-3 py-2 text-[14px] text-[#20241b] outline-none focus:border-[#c1622a]"
                    />
                    <input
                      value={editQuantity}
                      onChange={(e) => setEditQuantity(e.target.value)}
                      maxLength={50}
                      aria-label="Quantité"
                      className="w-[140px] rounded-[10px] border-[1.5px] border-[#e6e2da] bg-[#faf9f6] px-3 py-2 text-[14px] text-[#20241b] outline-none focus:border-[#c1622a]"
                    />
                    <button
                      type="submit"
                      disabled={busy === item.id}
                      className="rounded-[10px] bg-[#c1622a] px-4 py-2 text-[13px] font-bold text-white disabled:opacity-50"
                    >
                      {busy === item.id ? "…" : "OK"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="text-[12.5px] font-bold text-[#8a8577]"
                    >
                      Annuler
                    </button>
                  </form>
                ) : (
                  <>
                    <input
                      type="checkbox"
                      checked={item.isChecked}
                      disabled={busy === item.id}
                      onChange={() => run(item.id, () => toggleShoppingItemChecked(household.id, listId, item.id))}
                      aria-label={`Cocher ${item.name}`}
                      className="size-5 shrink-0 accent-[#c1622a]"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-[14px] font-bold ${item.isChecked ? "text-[#8a8577] line-through" : "text-[#20241b]"}`}
                      >
                        {item.name}
                      </p>
                      {item.quantity && (
                        <p className="text-[12px] text-[#8a8577]">{item.quantity}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditName(item.name);
                          setEditQuantity(item.quantity ?? "");
                        }}
                        className="text-[12.5px] font-bold text-[#8a8577]"
                      >
                        Modifier
                      </button>
                      {confirmDelete === item.id ? (
                        <button
                          type="button"
                          disabled={busy === item.id}
                          onClick={() => run(item.id, () => deleteShoppingItem(household.id, listId, item.id))}
                          className="text-[12.5px] font-bold text-[#b23a3a]"
                        >
                          Confirmer
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(item.id)}
                          className="text-[12.5px] font-bold text-[#b23a3a]"
                        >
                          Supprimer
                        </button>
                      )}
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}