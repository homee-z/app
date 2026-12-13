"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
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
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { GuestBanner } from "@/components/ui/GuestMode";
import { BrandLoader } from "@/components/ui/loading/BrandLoader";


export default function ShoppingListDetailPage() {
  const params = useParams<{ id: string }>();
  const listId = params.id;
  const household = useHousehold();
  // Un invité voit la liste mais ne peut rien modifier.
  const isGuest = household.role === "guest";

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

  // Renvoie true si l'action a réussi, false si elle a échoué. Les appelants
  // n'effacent la saisie / ne ferment le formulaire d'édition que sur succès,
  // pour ne jamais perdre ce que l'utilisateur a tapé en cas d'erreur.
  async function run(key: string, action: () => Promise<unknown>): Promise<boolean> {
    setBusy(key);
    setError(null);
    try {
      const result = await action();
      if (result !== null) await load();
      return true;
    } catch (err) {
      setError(frenchError(err));
      return false;
    } finally {
      setBusy(null);
      setConfirmDelete(null);
    }
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const success = await run("add", () => addShoppingItem(household.id, listId, trimmed, quantity.trim() || null));
    if (success) {
      setName("");
      setQuantity("");
    }
  }

  async function handleEdit(id: string) {
    const trimmed = editName.trim();
    if (!trimmed) return;
    const success = await run(id, () =>
      updateShoppingItem(household.id, listId, id, {
        name: trimmed,
        quantity: editQuantity.trim() || null,
      }),
    );
    if (success) {
      setEditingId(null);
    }
  }

  if (loading) {
    return <BrandLoader feature="courses" label="Chargement…" />;
  }

  if (!list) {
    return (
      <div className="px-5 py-12">
        <p className="text-[14px] text-danger">{error ?? "Liste introuvable."}</p>
        <Link href="/courses" className="mt-3 inline-block text-[13.5px] font-bold text-brand">
          ← Retour aux listes
        </Link>
      </div>
    );
  }

  return (
    <div>
      <main className="mx-auto flex w-full max-w-[640px] flex-col gap-[22px] px-5 pb-12 pt-7 lg:gap-7 lg:px-6 lg:pb-20 lg:pt-12">
        {isGuest && <GuestBanner />}
        <div className="flex flex-col gap-1">
          <Link href="/courses" className="text-[13px] font-semibold text-ink-faint">
            ← Listes de courses
          </Link>
          <h1 className="font-display text-[21px] font-extrabold text-ink lg:text-[26px]">
            {list.name}
          </h1>
        </div>

        {error && (
          <p role="alert" className="rounded-[12px] border border-danger-line bg-white px-4 py-3 text-[13px] text-danger">
            {error}
          </p>
        )}

        {!isGuest && (
          <Card className="flex flex-col gap-3">
            <form className="flex flex-col gap-3 lg:flex-row" onSubmit={handleAdd}>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                placeholder="Nom de l'item"
                aria-label="Nom de l'item"
                variant="field" className="flex-1 lg:text-[14.5px]"
              />
              <Input
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                maxLength={50}
                placeholder="Quantité (optionnel)"
                aria-label="Quantité"
                variant="field" className="lg:w-[180px] lg:text-[14.5px]"
              />
              <Button
                type="submit"
                disabled={busy === "add" || name.trim().length === 0}
                size="form"
              >
                {busy === "add" ? "…" : "Ajouter"}
              </Button>
            </form>
          </Card>
        )}

        {items.length === 0 ? (
          <Card className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-[14px] text-ink-faint">Cette liste est vide</p>
          </Card>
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
                    <Input
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      maxLength={100}
                      aria-label="Nom de l'item"
                      variant="field" fieldSize="sm" className="flex-1 text-[14px]"
                    />
                    <Input
                      value={editQuantity}
                      onChange={(e) => setEditQuantity(e.target.value)}
                      maxLength={50}
                      aria-label="Quantité"
                      variant="field" fieldSize="sm" className="w-[140px] text-[14px]"
                    />
                    <Button
                      type="submit"
                      disabled={busy === item.id}
                      size="xs"
                    >
                      {busy === item.id ? "…" : "OK"}
                    </Button>
                    <Button
                      onClick={() => setEditingId(null)}
                      variant="link" size="text" className="text-[12.5px]"
                    >
                      Annuler
                    </Button>
                  </form>
                ) : (
                  <>
                    <label
                      className={`flex shrink-0 items-center ${
                        isGuest || busy === item.id ? "cursor-not-allowed" : "cursor-pointer"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={item.isChecked}
                        disabled={isGuest || busy === item.id}
                        onChange={() =>
                          run(item.id, async () => {
                            const updated = await toggleShoppingItemChecked(
                              household.id,
                              listId,
                              item.id,
                              !item.isChecked,
                            );
                            if (!updated) {
                              setItems((prev) =>
                                prev.map((it) =>
                                  it.id === item.id
                                    ? { ...it, isChecked: !it.isChecked }
                                    : it,
                                ),
                              );
                            }
                            return updated;
                          })
                        }
                        aria-label={`Cocher ${item.name}`}
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden
                        className={`flex size-5 items-center justify-center rounded-md ring-[1.5px] ring-inset peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand ${
                          item.isChecked ? "bg-brand ring-brand" : "bg-white ring-line"
                        } ${isGuest || busy === item.id ? "opacity-60" : ""}`}
                      >
                        {item.isChecked && <Check className="size-3.5 text-white" strokeWidth={3} />}
                      </span>
                    </label>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-[14px] font-bold ${item.isChecked ? "text-ink-faint line-through" : "text-ink"}`}
                      >
                        {item.quantity && (
                          <span className="font-normal text-ink-faint">{item.quantity} </span>
                        )}
                        {item.name}
                      </p>
                    </div>
                    {!isGuest && (
                      <div className="flex items-center gap-3">
                        <Button
                          onClick={() => {
                            setEditingId(item.id);
                            setEditName(item.name);
                            setEditQuantity(item.quantity ?? "");
                          }}
                          variant="link" size="text" className="text-[12.5px]"
                        >
                          Modifier
                        </Button>
                        {confirmDelete === item.id ? (
                          <Button
                            disabled={busy === item.id}
                            onClick={() => run(item.id, () => deleteShoppingItem(household.id, listId, item.id))}
                            variant="link-danger" size="text" className="text-[12.5px]"
                          >
                            Confirmer
                          </Button>
                        ) : (
                          <Button
                            onClick={() => setConfirmDelete(item.id)}
                            variant="link-danger" size="text" className="text-[12.5px]"
                          >
                            Supprimer
                          </Button>
                        )}
                      </div>
                    )}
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