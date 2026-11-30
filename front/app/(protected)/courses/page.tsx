"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useHousehold } from "@/hooks/useHousehold";
import {
  listShoppingLists,
  createShoppingList,
  renameShoppingList,
  deleteShoppingList,
} from "@/lib/api/shopping-lists.api";
import type { ShoppingList } from "@/types/shopping-list-types";
import { frenchError } from "@/lib/errors";

const card = "rounded-[18px] bg-white p-5 lg:rounded-[20px] lg:p-7";

export default function CoursesPage() {
  const household = useHousehold();

  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const load = useCallback(async () => {
    try {
      const all = await listShoppingLists(household.id);
      setLists(all);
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
  }

  async function handleRename(id: string) {
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    await run(id, () => renameShoppingList(household.id, id, trimmed));
    setRenamingId(null);
  }

  if (loading) {
    return <p className="px-5 py-12 text-[14px] text-[#8a8577]">Chargement…</p>;
  }

  return (
    <div className="min-h-screen bg-[#faf9f6]">
      <main className="mx-auto flex w-full max-w-[640px] flex-col gap-[22px] px-5 pb-12 pt-7 lg:gap-7 lg:px-6 lg:pb-20 lg:pt-12">
        <h1 className="font-display text-[21px] font-extrabold text-[#20241b] lg:text-[26px]">
          Listes de courses
        </h1>

        {error && (
          <p role="alert" className="rounded-[12px] border border-[#f0d9d9] bg-white px-4 py-3 text-[13px] text-[#b23a3a]">
            {error}
          </p>
        )}

        <section className={`${card} flex flex-col gap-3`}>
          <form className="flex flex-col gap-3 lg:flex-row" onSubmit={handleCreate}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              placeholder="Nom de la liste"
              aria-label="Nom de la liste"
              className="flex-1 rounded-[10px] border-[1.5px] border-[#e6e2da] bg-[#faf9f6] px-3.5 py-3 text-[14px] text-[#20241b] outline-none focus:border-[#c1622a] lg:text-[14.5px]"
            />
            <button
              type="submit"
              disabled={busy === "create" || name.trim().length === 0}
              className="rounded-[12px] bg-[#c1622a] px-[22px] py-3 text-[14px] font-bold text-white hover:bg-[#93481a] disabled:opacity-50"
            >
              {busy === "create" ? "…" : "Créer une liste"}
            </button>
          </form>
        </section>

        {lists.length === 0 ? (
          <section className={`${card} flex flex-col items-center gap-3 py-10 text-center`}>
            <p className="text-[14px] text-[#8a8577]">Aucune liste de courses</p>
          </section>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {lists.map((list) => (
              <li
                key={list.id}
                className="flex flex-wrap items-center gap-3 rounded-[14px] bg-white p-4 lg:px-5 lg:py-4"
              >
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
                      className="flex-1 rounded-[10px] border-[1.5px] border-[#e6e2da] bg-[#faf9f6] px-3 py-2 text-[14px] text-[#20241b] outline-none focus:border-[#c1622a]"
                    />
                    <button
                      type="submit"
                      disabled={busy === list.id}
                      className="rounded-[10px] bg-[#c1622a] px-4 py-2 text-[13px] font-bold text-white disabled:opacity-50"
                    >
                      {busy === list.id ? "…" : "OK"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenamingId(null)}
                      className="text-[12.5px] font-bold text-[#8a8577]"
                    >
                      Annuler
                    </button>
                  </form>
                ) : (
                  <>
                    <Link
                      href={`/courses/${list.id}`}
                      className="min-w-0 flex-1 truncate text-[14px] font-bold text-[#20241b] hover:underline"
                    >
                      {list.name}
                    </Link>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(list.id);
                          setRenameValue(list.name);
                        }}
                        className="text-[12.5px] font-bold text-[#8a8577]"
                      >
                        Renommer
                      </button>
                      {confirmDelete === list.id ? (
                        <button
                          type="button"
                          disabled={busy === list.id}
                          onClick={() => run(list.id, () => deleteShoppingList(household.id, list.id))}
                          className="text-[12.5px] font-bold text-[#b23a3a]"
                        >
                          Confirmer
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(list.id)}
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