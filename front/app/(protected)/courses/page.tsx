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

const card = "rounded-[18px] bg-white p-5 lg:rounded-[20px] lg:p-7";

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
  a_faire: "bg-[#f1efe9] text-[#8a8577]",
  en_cours: "bg-[#fbe9df] text-[#c1622a]",
  terminee: "bg-[#e3f1e6] text-[#2f7a4a]",
};

export default function CoursesPage() {
  const household = useHousehold();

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

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    await run("create", () => createShoppingList(household.id, trimmed));
    setName("");
    setShowCreate(false);
  }

  async function handleRename(id: string) {
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    await run(id, () => renameShoppingList(household.id, id, trimmed));
    setRenamingId(null);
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
    return <p className="px-5 py-12 text-[14px] text-[#8a8577]">Chargement…</p>;
  }

  return (
    <div className="min-h-screen bg-[#faf9f6]">
      <main className="mx-auto flex w-full max-w-[960px] flex-col gap-[22px] px-5 pb-12 pt-7 lg:gap-7 lg:px-6 lg:pb-20 lg:pt-12">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-[21px] font-extrabold text-[#20241b] lg:text-[26px]">
              Listes de courses
            </h1>
            <p className="mt-1 text-[13px] text-[#8a8577]">
              {lists.length} liste{lists.length > 1 ? "s" : ""} · {counts.enCours} en cours
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="shrink-0 rounded-[12px] bg-[#c1622a] px-[18px] py-3 text-[13.5px] font-bold text-white hover:bg-[#93481a]"
          >
            + Nouvelle liste
          </button>
        </div>

        {error && (
          <p role="alert" className="rounded-[12px] border border-[#f0d9d9] bg-white px-4 py-3 text-[13px] text-[#b23a3a]">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("en_cours")}
            className={`rounded-[10px] px-4 py-2 text-[13px] font-bold ${
              tab === "en_cours" ? "bg-[#20241b] text-white" : "bg-white text-[#8a8577]"
            }`}
          >
            En cours {counts.enCours}
          </button>
          <button
            type="button"
            onClick={() => setTab("terminees")}
            className={`rounded-[10px] px-4 py-2 text-[13px] font-bold ${
              tab === "terminees" ? "bg-[#20241b] text-white" : "bg-white text-[#8a8577]"
            }`}
          >
            Terminées {counts.terminees}
          </button>
        </div>

        {showCreate && (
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
              <h2 className="text-[16px] font-extrabold text-[#20241b]">Nouvelle liste</h2>
              <form className="mt-4 flex flex-col gap-3" onSubmit={handleCreate}>
                <input
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                  placeholder="Nom de la liste"
                  aria-label="Nom de la liste"
                  className="rounded-[10px] border-[1.5px] border-[#e6e2da] bg-[#faf9f6] px-3.5 py-3 text-[14px] text-[#20241b] outline-none focus:border-[#c1622a]"
                />
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    className="text-[13px] font-bold text-[#8a8577]"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={busy === "create" || name.trim().length === 0}
                    className="rounded-[10px] bg-[#c1622a] px-5 py-2.5 text-[13.5px] font-bold text-white disabled:opacity-50"
                  >
                    {busy === "create" ? "…" : "Créer"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {visibleLists.length === 0 ? (
          <section className={`${card} flex flex-col items-center gap-3 py-10 text-center`}>
            <p className="text-[14px] text-[#8a8577]">
              {tab === "terminees" ? "Aucune liste terminée" : "Aucune liste de courses"}
            </p>
          </section>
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
                <div key={list.id} className={`${card} flex flex-col gap-3`}>
                  <div className="flex items-start justify-between gap-2">
                    {renamingId === list.id ? (
                      <form
                        className="flex flex-1 gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleRename(list.id);
                        }}
                      >
                        <input
                          autoFocus
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          maxLength={100}
                          aria-label="Renommer la liste"
                          className="min-w-0 flex-1 rounded-[10px] border-[1.5px] border-[#e6e2da] bg-[#faf9f6] px-3 py-2 text-[13.5px] text-[#20241b] outline-none focus:border-[#c1622a]"
                        />
                        <button
                          type="submit"
                          disabled={busy === list.id}
                          className="rounded-[10px] bg-[#c1622a] px-3 py-2 text-[12.5px] font-bold text-white disabled:opacity-50"
                        >
                          OK
                        </button>
                      </form>
                    ) : (
                      <Link
                        href={`/courses/${list.id}`}
                        className="min-w-0 flex-1 truncate text-[15px] font-extrabold text-[#20241b] hover:underline"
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

                  <div className="flex items-center justify-between text-[12.5px] text-[#8a8577]">
                    <span>
                      {total === 0 ? "Aucun article" : `${checkedCount} sur ${total} articles`}
                    </span>
                    {total > 0 && <span className="font-bold text-[#20241b]">{percent}%</span>}
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f1efe9]">
                    <div
                      className="h-full rounded-full bg-[#c1622a] transition-all"
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  {preview.length > 0 && (
                    <ul className="flex flex-col gap-1.5">
                      {preview.map((item) => (
                        <li key={item.id} className="flex items-center gap-2 text-[13px]">
                          <input
                            type="checkbox"
                            checked={item.isChecked}
                            aria-label={item.name}
                            onChange={() =>
                              run(`toggle-${item.id}`, () =>
                                toggleShoppingItemChecked(household.id, list.id, item.id),
                              )
                            }
                            className="h-4 w-4 shrink-0 accent-[#c1622a]"
                          />
                          <span
                            className={`truncate ${
                              item.isChecked ? "text-[#8a8577] line-through" : "text-[#20241b]"
                            }`}
                          >
                            {item.name}
                          </span>
                        </li>
                      ))}
                      {remaining > 0 && (
                        <li className="text-[12px] text-[#8a8577]">+ {remaining} autres</li>
                      )}
                    </ul>
                  )}

                  <div className="mt-1 flex items-center justify-between border-t border-[#e6e2da] pt-3">
                    <div className="flex items-center gap-1.5 text-[11.5px] text-[#8a8577]">
                      {list.choreId && <span>🔗 Liée à une corvée</span>}
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(list.id);
                          setRenameValue(list.name);
                        }}
                        className="text-[12px] font-bold text-[#8a8577]"
                      >
                        Renommer
                      </button>
                      {confirmDelete === list.id ? (
                        <button
                          type="button"
                          disabled={busy === list.id}
                          onClick={() => run(list.id, () => deleteShoppingList(household.id, list.id))}
                          className="text-[12px] font-bold text-[#b23a3a]"
                        >
                          Confirmer
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(list.id)}
                          className="text-[12px] font-bold text-[#b23a3a]"
                        >
                          Supprimer
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}