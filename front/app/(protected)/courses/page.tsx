"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useHousehold } from "@/hooks/useHousehold";
import {
  listShoppingLists,
  createShoppingList,
  renameShoppingList,
  deleteShoppingList,
} from "@/lib/api/shopping-lists.api";
import { listShoppingItems, toggleShoppingItemChecked } from "@/lib/api/shopping-items.api";
import type { ShoppingList } from "@/types/shopping-list-types";
import type { ShoppingItem } from "@/types/shopping-item-types";
import { frenchError } from "@/lib/errors";
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from "@/components/ui/loading/ProgressBar";
import { GuestBanner } from "@/components/ui/GuestMode";


type Status = "a_faire" | "en_cours" | "terminee";

function getStatus(items: ShoppingItem[]): Status {
  if (items.length === 0) return "a_faire";
  const checked = items.filter((i) => i.isChecked).length;
  return checked === items.length ? "terminee" : "en_cours";
}

const STATUS_LABEL: Record<Status, string> = {
  a_faire: "À faire",
  en_cours: "En cours",
  terminee: "Terminée",
};

const STATUS_BADGE: Record<Status, string> = {
  a_faire: "bg-surface-muted text-ink-faint",
  en_cours: "bg-brand-blush text-brand",
  terminee: "bg-success-pale text-success-bright",
};

export default function CoursesPage() {
  const household = useHousehold();
  // Un invité voit les listes mais ne peut rien modifier.
  const isGuest = household.role === "guest";

  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [itemsByList, setItemsByList] = useState<Record<string, ShoppingItem[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [tab, setTab] = useState<"en_cours" | "terminees">("en_cours");
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const load = useCallback(async () => {
    try {
      const all = await listShoppingLists(household.id);
      setLists(all);
      const entries = await Promise.all(
        all.map(async (list) => {
          const items = await listShoppingItems(household.id, list.id);
          return [list.id, items] as const;
        }),
      );
      setItemsByList(Object.fromEntries(entries));
      setError(null);
    } catch (err) {
      setError(frenchError(err));
    } finally {
      setLoading(false);
    }
  }, [household.id]);

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, [load]);

  // Renvoie true si l'action a réussi, false si elle a échoué. Les appelants
  // n'effacent la saisie / ne ferment la modale ou le formulaire que sur succès,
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

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const success = await run("create", () => createShoppingList(household.id, trimmed));
    if (success) {
      setName("");
      setShowCreate(false);
    }
  }

  async function handleRename(id: string) {
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    const success = await run(id, () => renameShoppingList(household.id, id, trimmed));
    if (success) {
      setRenamingId(null);
    }
  }

  const visibleLists = useMemo(() => {
    return lists.filter((list) => {
      const status = getStatus(itemsByList[list.id] ?? []);
      return tab === "terminees" ? status === "terminee" : status !== "terminee";
    });
  }, [lists, itemsByList, tab]);

  const counts = useMemo(() => {
    let enCours = 0;
    let terminees = 0;
    for (const list of lists) {
      const status = getStatus(itemsByList[list.id] ?? []);
      if (status === "terminee") terminees += 1;
      else enCours += 1;
    }
    return { enCours, terminees };
  }, [lists, itemsByList]);

  if (loading) {
    return <p className="px-5 py-12 text-[14px] text-ink-faint">Chargement…</p>;
  }

  return (
    <div>
      <main className="mx-auto flex w-full max-w-[960px] flex-col gap-[22px] px-5 pb-12 pt-7 lg:gap-7 lg:px-6 lg:pb-20 lg:pt-12">
        {isGuest && <GuestBanner />}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-[21px] font-extrabold text-ink lg:text-[26px]">
              Listes de courses
            </h1>
            <p className="mt-1 text-[13px] text-ink-faint">
              {lists.length} liste{lists.length > 1 ? "s" : ""} · {counts.enCours} en cours
            </p>
          </div>
          {!isGuest && (
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="shrink-0 rounded-[12px] bg-brand px-[18px] py-3 text-[13.5px] font-bold text-white hover:bg-brand-darker"
              >
                + Nouvelle liste
              </button>
          )}
        </div>

        {error && (
          <p role="alert" className="rounded-[12px] border border-danger-line bg-white px-4 py-3 text-[13px] text-danger">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("en_cours")}
            className={`rounded-[10px] px-4 py-2 text-[13px] font-bold ${
              tab === "en_cours" ? "bg-ink text-white" : "bg-white text-ink-faint"
            }`}
          >
            En cours {counts.enCours}
          </button>
          <button
            type="button"
            onClick={() => setTab("terminees")}
            className={`rounded-[10px] px-4 py-2 text-[13px] font-bold ${
              tab === "terminees" ? "bg-ink text-white" : "bg-white text-ink-faint"
            }`}
          >
            Terminées {counts.terminees}
          </button>
        </div>

        {showCreate && !isGuest && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setShowCreate(false)}
          >
            <div
              className="w-full max-w-[420px] rounded-[18px] bg-white p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-[16px] font-extrabold text-ink">Nouvelle liste</h2>
              <form className="mt-4 flex flex-col gap-3" onSubmit={handleCreate}>
                <Input
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                  placeholder="Nom de la liste"
                  aria-label="Nom de la liste"
                  variant="field"
                />
                <div className="flex justify-end gap-3">
                  <Button
                    onClick={() => setShowCreate(false)}
                    variant="link" size="text" className="text-[13px]"
                  >
                    Annuler
                  </Button>
                  <button
                    type="submit"
                    disabled={busy === "create" || name.trim().length === 0}
                    className="rounded-[10px] bg-brand px-5 py-2.5 text-[13.5px] font-bold text-white disabled:opacity-50"
                  >
                    {busy === "create" ? "…" : "Créer"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {visibleLists.length === 0 ? (
          <Card className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-[14px] text-ink-faint">
              {tab === "terminees" ? "Aucune liste terminée" : "Aucune liste de courses"}
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleLists.map((list) => {
              const items = itemsByList[list.id] ?? [];
              const checkedCount = items.filter((i) => i.isChecked).length;
              const total = items.length;
              const percent = total === 0 ? 0 : Math.round((checkedCount / total) * 100);
              const status = getStatus(items);
              const preview = items.slice(0, 3);
              const remaining = total - preview.length;

              return (
                <Card as="div" key={list.id} className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    {renamingId === list.id ? (
                      <form
                        className="flex flex-1 gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleRename(list.id);
                        }}
                      >
                        <Input
                          autoFocus
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          maxLength={100}
                          aria-label="Renommer la liste"
                          variant="field" fieldSize="sm" className="min-w-0 flex-1 text-[13.5px]"
                        />
                        <button
                          type="submit"
                          disabled={busy === list.id}
                          className="rounded-[10px] bg-brand px-3 py-2 text-[12.5px] font-bold text-white disabled:opacity-50"
                        >
                          OK
                        </button>
                      </form>
                    ) : (
                      <Link
                        href={`/courses/${list.id}`}
                        className="min-w-0 flex-1 truncate text-[15px] font-extrabold text-ink hover:underline"
                      >
                        {list.name}
                      </Link>
                    )}
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_BADGE[status]}`}
                    >
                      {STATUS_LABEL[status]}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[12.5px] text-ink-faint">
                    <span>
                      {total === 0 ? "Aucun article" : `${checkedCount} sur ${total} articles`}
                    </span>
                    {total > 0 && <span className="font-bold text-ink">{percent}%</span>}
                  </div>
                  <ProgressBar value={percent} animated label={`Avancement de ${list.name}`} />

                  {preview.length > 0 && (
                    <ul className="flex flex-col gap-1.5">
                      {preview.map((item) => (
                        <li key={item.id} className="flex items-center gap-2 text-[13px]">
                          <input
                            type="checkbox"
                            checked={item.isChecked}
                            aria-label={item.name}
                            disabled={isGuest}
                            onChange={() =>
                              run(`toggle-${item.id}`, async () => {
                                const updated = await toggleShoppingItemChecked(
                                  household.id,
                                  list.id,
                                  item.id,
                                );
                                if (!updated) {
                                  setItemsByList((prev) => ({
                                    ...prev,
                                    [list.id]: (prev[list.id] ?? []).map((it) =>
                                      it.id === item.id
                                        ? { ...it, isChecked: !it.isChecked }
                                        : it,
                                    ),
                                  }));
                                }
                                return updated;
                              })
                            }
                            className="h-4 w-4 shrink-0 accent-brand disabled:cursor-not-allowed"
                          />
                          <span
                            className={`truncate ${
                              item.isChecked ? "text-ink-faint line-through" : "text-ink"
                            }`}
                          >
                            {item.name}
                          </span>
                        </li>
                      ))}
                      {remaining > 0 && (
                        <li className="text-[12px] text-ink-faint">+ {remaining} autres</li>
                      )}
                    </ul>
                  )}

                  <div className="mt-1 flex items-center justify-between border-t border-line pt-3">
                    <div className="flex items-center gap-1.5 text-[11.5px] text-ink-faint">
                      {list.choreId && <span>🔗 Liée à une corvée</span>}
                    </div>
                    {!isGuest && (
                      <div className="flex items-center gap-3">
                        <Button
                          onClick={() => {
                            setRenamingId(list.id);
                            setRenameValue(list.name);
                          }}
                          variant="link" size="text" className="text-[12px]"
                        >
                          Renommer
                        </Button>
                        {confirmDelete === list.id ? (
                          <Button
                            disabled={busy === list.id}
                            onClick={() => run(list.id, () => deleteShoppingList(household.id, list.id))}
                            variant="link-danger" size="text" className="text-[12px]"
                          >
                            Confirmer
                          </Button>
                        ) : (
                          <Button
                            onClick={() => setConfirmDelete(list.id)}
                            variant="link-danger" size="text" className="text-[12px]"
                          >
                            Supprimer
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
