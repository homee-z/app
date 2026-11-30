"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useHousehold } from "@/hooks/useHousehold";
import {
  listBudgetEntries,
  createBudgetEntry,
  updateBudgetEntry,
  deleteBudgetEntry,
} from "@/lib/api/budget.api";
import type { BudgetEntry } from "@/types/budget-entry-types";
import { frenchError } from "@/lib/errors";

const card = "rounded-[18px] bg-white p-5 lg:rounded-[20px] lg:p-7";
const btnOutline =
  "rounded-[12px] border border-[#e6e2da] bg-white px-[18px] py-[11px] text-[13px] font-bold text-[#25291f] transition-colors hover:bg-[#faf9f6] disabled:opacity-50 lg:text-[13.5px]";

const todayIso = () => new Date().toISOString().slice(0, 10);

function formatAmount(amount: number) {
  return amount.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
}

function emptyForm() {
  return { label: "", amount: "", category: "", date: todayIso() };
}

export default function BudgetPage() {
  const household = useHousehold();

  const [entries, setEntries] = useState<BudgetEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const [modal, setModal] = useState<null | "create" | string>(null);
  const [form, setForm] = useState(emptyForm());

  const load = useCallback(async () => {
    try {
      const all = await listBudgetEntries(household.id);
      setEntries([...all].sort((a, b) => b.date.localeCompare(a.date)));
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

  function openCreate() {
    setForm(emptyForm());
    setModal("create");
  }

  function openEdit(entry: BudgetEntry) {
    setForm({
      label: entry.label,
      amount: String(entry.amount),
      category: entry.category ?? "",
      date: entry.date.slice(0, 10),
    });
    setModal(entry.id);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const label = form.label.trim();
    const amount = Number(form.amount);
    if (!label || !Number.isFinite(amount) || amount <= 0) return;

    const payload = {
      label,
      amount,
      category: form.category.trim() || undefined,
      date: form.date,
    };

    setBusy("submit");
    setError(null);
    try {
      if (modal === "create") {
        await createBudgetEntry(household.id, payload);
      } else if (modal) {
        await updateBudgetEntry(household.id, modal, payload);
      }
      await load();
      setModal(null);
    } catch (err) {
      setError(frenchError(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete(id: string) {
    setBusy(id);
    setError(null);
    try {
      await deleteBudgetEntry(household.id, id);
      await load();
    } catch (err) {
      setError(frenchError(err));
    } finally {
      setBusy(null);
      setConfirmDelete(null);
    }
  }

  if (loading) {
    return <p className="px-5 py-12 text-[14px] text-[#8a8577]">Chargement…</p>;
  }

  const total = entries.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="min-h-screen bg-[#faf9f6]">
      <main className="mx-auto flex w-full max-w-[640px] flex-col gap-[22px] px-5 pb-12 pt-7 lg:gap-7 lg:px-6 lg:pb-20 lg:pt-12">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-[21px] font-extrabold text-[#20241b] lg:text-[26px]">
            Budget
          </h1>
          <button
            type="button"
            onClick={openCreate}
            className="rounded-[12px] bg-[#c1622a] px-[18px] py-[11px] text-[13.5px] font-bold text-white hover:bg-[#93481a]"
          >
            + Ajouter une dépense
          </button>
        </div>

        {error && (
          <p role="alert" className="rounded-[12px] border border-[#f0d9d9] bg-white px-4 py-3 text-[13px] text-[#b23a3a]">
            {error}
          </p>
        )}

        <section className={`${card} flex items-center justify-between`}>
          <span className="text-[13.5px] font-semibold text-[#8a8577]">Total des dépenses</span>
          <span className="font-display text-[20px] font-extrabold text-[#20241b]">{formatAmount(total)}</span>
        </section>

        {entries.length === 0 ? (
          <section className={`${card} flex flex-col items-center gap-3 py-10 text-center`}>
            <p className="text-[14px] text-[#8a8577]">Aucune dépense enregistrée</p>
            <button
              type="button"
              onClick={openCreate}
              className="rounded-[12px] bg-[#c1622a] px-[18px] py-[11px] text-[13.5px] font-bold text-white hover:bg-[#93481a]"
            >
              Ajouter une dépense
            </button>
          </section>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {entries.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center gap-3 rounded-[14px] bg-white p-4 lg:px-5 lg:py-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold text-[#20241b]">{entry.label}</p>
                  <p className="text-[12px] text-[#8a8577]">
                    {new Date(entry.date).toLocaleDateString("fr-FR")}
                    {entry.category && ` · ${entry.category}`}
                  </p>
                </div>
                <span className="text-[14px] font-bold text-[#20241b]">{formatAmount(entry.amount)}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openEdit(entry)}
                    className="text-[12.5px] font-bold text-[#8a8577]"
                  >
                    Modifier
                  </button>
                  {confirmDelete === entry.id ? (
                    <button
                      type="button"
                      disabled={busy === entry.id}
                      onClick={() => handleDelete(entry.id)}
                      className="text-[12.5px] font-bold text-[#b23a3a]"
                    >
                      {busy === entry.id ? "…" : "Confirmer"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(entry.id)}
                      className="text-[12.5px] font-bold text-[#b23a3a]"
                    >
                      Supprimer
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>

      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          onClick={() => setModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="budget-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-[420px] flex-col gap-4 rounded-[20px] bg-white p-6 shadow-xl"
          >
            <h2 id="budget-modal-title" className="font-display text-[17px] font-extrabold text-[#20241b]">
              {modal === "create" ? "Ajouter une dépense" : "Modifier la dépense"}
            </h2>
            <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
              <input
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                maxLength={200}
                placeholder="Libellé"
                aria-label="Libellé"
                className="rounded-[10px] border-[1.5px] border-[#e6e2da] bg-[#faf9f6] px-3.5 py-3 text-[14px] text-[#20241b] outline-none focus:border-[#c1622a]"
              />
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="Montant (€)"
                aria-label="Montant"
                className="rounded-[10px] border-[1.5px] border-[#e6e2da] bg-[#faf9f6] px-3.5 py-3 text-[14px] text-[#20241b] outline-none focus:border-[#c1622a]"
              />
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                maxLength={100}
                placeholder="Catégorie (optionnel)"
                aria-label="Catégorie"
                className="rounded-[10px] border-[1.5px] border-[#e6e2da] bg-[#faf9f6] px-3.5 py-3 text-[14px] text-[#20241b] outline-none focus:border-[#c1622a]"
              />
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                aria-label="Date"
                className="rounded-[10px] border-[1.5px] border-[#e6e2da] bg-[#faf9f6] px-3.5 py-3 text-[14px] text-[#20241b] outline-none focus:border-[#c1622a]"
              />
              <div className="flex gap-2.5">
                <button
                  type="submit"
                  disabled={busy === "submit"}
                  className="flex-1 rounded-[12px] bg-[#c1622a] py-3 text-[14px] font-bold text-white hover:bg-[#93481a] disabled:opacity-50"
                >
                  {busy === "submit" ? "…" : "Enregistrer"}
                </button>
                <button type="button" onClick={() => setModal(null)} className={btnOutline}>
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}