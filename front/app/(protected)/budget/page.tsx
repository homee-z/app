"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useHousehold } from "@/hooks/useHousehold";
import {
  listBudgetEntries,
  createBudgetEntry,
  updateBudgetEntry,
  deleteBudgetEntry,
} from "@/lib/api/budget.api";
import { listMembers } from "@/lib/api/households.api";
import type { BudgetEntry } from "@/types/budget-entry-types";
import type { HouseholdMember } from "@/types/household-types";
import { frenchError } from "@/lib/errors";

const card = "rounded-[18px] bg-white p-5 lg:rounded-[20px] lg:p-7";
const btnOutline =
  "rounded-[12px] border border-[#e6e2da] bg-white px-[18px] py-[11px] text-[13px] font-bold text-[#25291f] transition-colors hover:bg-[#faf9f6] disabled:opacity-50 lg:text-[13.5px]";

const todayIso = () => new Date().toISOString().slice(0, 10);

const MONTHS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

const DOT_COLORS = ["#c1622a", "#2f7a4a", "#3a5a8a", "#8a5ac1", "#b23a3a", "#8a7a2f", "#2f8a8a"];

const NO_CATEGORY = "__sans_categorie__";

function formatAmount(amount: number) {
  return amount.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
}

function emptyForm() {
  return { label: "", amount: "", category: "", date: todayIso() };
}

function monthKeyOf(dateStr: string) {
  return dateStr.slice(0, 7);
}

function dayKeyOf(dateStr: string) {
  return dateStr.slice(0, 10);
}

export default function BudgetPage() {
  const household = useHousehold();

  const [entries, setEntries] = useState<BudgetEntry[]>([]);
  const [members, setMembers] = useState<HouseholdMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const [modal, setModal] = useState<null | "create" | string>(null);
  const [form, setForm] = useState(emptyForm());

  const load = useCallback(async () => {
    try {
      const [allEntries, allMembers] = await Promise.all([
        listBudgetEntries(household.id),
        listMembers(household.id),
      ]);
      setEntries([...allEntries].sort((a, b) => b.date.localeCompare(a.date)));
      setMembers(allMembers);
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

  const monthKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}`;
  const monthLabel = `${MONTHS[cursor.month]} ${cursor.year}`;

  const monthEntries = useMemo(
    () => entries.filter((e) => monthKeyOf(e.date) === monthKey),
    [entries, monthKey],
  );

  const monthTotal = useMemo(
    () => monthEntries.reduce((sum, e) => sum + e.amount, 0),
    [monthEntries],
  );

  const byCategory = useMemo(() => {
    const totals = new Map<string, number>();
    for (const e of monthEntries) {
      const key = e.category?.trim() || NO_CATEGORY;
      totals.set(key, (totals.get(key) ?? 0) + e.amount);
    }
    return [...totals.entries()]
      .map(([key, amount]) => ({ key, label: key === NO_CATEGORY ? "Sans catégorie" : key, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [monthEntries]);

  const memberName = useCallback(
    (userId: string) => {
      const member = members.find((m) => m.userId === userId);
      return member ? member.firstName : "Membre";
    },
    [members],
  );

  const byMember = useMemo(() => {
    const totals = new Map<string, number>();
    for (const e of monthEntries) {
      totals.set(e.createdById, (totals.get(e.createdById) ?? 0) + e.amount);
    }
    return [...totals.entries()]
      .map(([userId, amount]) => ({ userId, name: memberName(userId), amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [monthEntries, memberName]);

  const categoryChips = useMemo(() => {
    const keys = new Set(byCategory.map((c) => c.key));
    return [{ key: "all", label: "Toutes" }, ...byCategory.filter((c) => keys.has(c.key)).map((c) => ({ key: c.key, label: c.label }))];
  }, [byCategory]);

  const activeCategoryFilter = categoryChips.some((c) => c.key === categoryFilter)
    ? categoryFilter
    : "all";

  const filteredHistorique = useMemo(() => {
        if (activeCategoryFilter === "all") return monthEntries;
    return monthEntries.filter((e) => (e.category?.trim() || NO_CATEGORY) === activeCategoryFilter);
  }, [monthEntries, activeCategoryFilter]);

  const historiqueGroups = useMemo(() => {
    const groups = new Map<string, BudgetEntry[]>();
    for (const e of filteredHistorique) {
      const key = dayKeyOf(e.date);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(e);
    }
    for (const list of groups.values()) {
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return [...groups.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredHistorique]);

  function dayLabel(dayKey: string) {
    const date = new Date(dayKey);
    const isToday = dayKey === todayIso();
    const weekday = date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    const text = weekday.toUpperCase();
    return isToday ? `AUJOURD'HUI · ${text}` : text;
  }

  if (loading) {
    return <p className="px-5 py-12 text-[14px] text-[#8a8577]">Chargement…</p>;
  }

  return (
    <div className="min-h-screen bg-[#faf9f6]">
      <main className="mx-auto flex w-full max-w-[1100px] flex-col gap-[22px] px-5 pb-12 pt-7 lg:gap-7 lg:px-6 lg:pb-20 lg:pt-12">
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

        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setCursor((c) => (c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }))}
            className="rounded-full border border-[#e6e2da] bg-white px-3 py-1.5 text-[14px] font-bold text-[#20241b] hover:bg-[#faf9f6]"
            aria-label="Mois précédent"
          >
            ←
          </button>
          <span className="text-[15px] font-extrabold text-[#20241b]">{monthLabel}</span>
          <button
            type="button"
            onClick={() => setCursor((c) => (c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }))}
            className="rounded-full border border-[#e6e2da] bg-white px-3 py-1.5 text-[14px] font-bold text-[#20241b] hover:bg-[#faf9f6]"
            aria-label="Mois suivant"
          >
            →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <section className={card}>
              <span className="text-[13px] font-semibold text-[#8a8577]">Dépensé en {MONTHS[cursor.month].toLowerCase()}</span>
              <p className="mt-1 font-display text-[28px] font-extrabold text-[#20241b]">{formatAmount(monthTotal)}</p>
            </section>

            <section className={`${card} flex flex-col gap-3`}>
              <h2 className="text-[14px] font-extrabold text-[#20241b]">Par catégorie</h2>
              {byCategory.length === 0 ? (
                <p className="text-[13px] text-[#8a8577]">Aucune dépense ce mois-ci</p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {byCategory.map((c, i) => (
                    <li key={c.key} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="flex items-center gap-2 font-semibold text-[#20241b]">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: DOT_COLORS[i % DOT_COLORS.length] }}
                          />
                          {c.label}
                        </span>
                        <span className="font-bold text-[#20241b]">{formatAmount(c.amount)}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f1efe9]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${monthTotal === 0 ? 0 : Math.round((c.amount / monthTotal) * 100)}%`,
                            backgroundColor: DOT_COLORS[i % DOT_COLORS.length],
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={`${card} flex flex-col gap-3`}>
              <h2 className="text-[14px] font-extrabold text-[#20241b]">Qui a payé</h2>
              {byMember.length === 0 ? (
                <p className="text-[13px] text-[#8a8577]">Aucune dépense ce mois-ci</p>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {byMember.map((m) => (
                    <li key={m.userId} className="flex items-center justify-between text-[13px]">
                      <span className="font-semibold text-[#20241b]">{m.name}</span>
                      <span className="font-bold text-[#20241b]">{formatAmount(m.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className={`${card} flex flex-col gap-4`}>
            <div className="flex items-baseline justify-between">
              <h2 className="text-[14px] font-extrabold text-[#20241b]">Historique</h2>
              <span className="text-[12.5px] text-[#8a8577]">
                {filteredHistorique.length} dépense{filteredHistorique.length > 1 ? "s" : ""} · {formatAmount(filteredHistorique.reduce((s, e) => s + e.amount, 0))}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {categoryChips.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCategoryFilter(c.key)}
                  className={`rounded-full px-3 py-1.5 text-[12px] font-bold ${
                    activeCategoryFilter === c.key ? "bg-[#20241b] text-white" : "bg-[#f1efe9] text-[#8a8577]"                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {historiqueGroups.length === 0 ? (
              <p className="py-6 text-center text-[13.5px] text-[#8a8577]">Aucune dépense pour cette période</p>
            ) : (
              <div className="flex flex-col gap-4">
                {historiqueGroups.map(([dayKey, dayEntries]) => (
                  <div key={dayKey} className="flex flex-col gap-2">
                    <p className="text-[11px] font-bold tracking-wide text-[#8a8577]">{dayLabel(dayKey)}</p>
                    <ul className="flex flex-col gap-2">
                      {dayEntries.map((entry) => (
                        <li
                          key={entry.id}
                          className="flex flex-wrap items-center gap-3 rounded-[12px] bg-[#faf9f6] p-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-bold text-[#20241b]">{entry.label}</p>
                            <p className="text-[11.5px] text-[#8a8577]">
                              {memberName(entry.createdById)}
                              {entry.category && ` · ${entry.category}`}
                            </p>
                          </div>
                          <span className="text-[13.5px] font-bold text-[#20241b]">{formatAmount(entry.amount)}</span>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => openEdit(entry)}
                              className="text-[11.5px] font-bold text-[#8a8577]"
                            >
                              Modifier
                            </button>
                            {confirmDelete === entry.id ? (
                              <button
                                type="button"
                                disabled={busy === entry.id}
                                onClick={() => handleDelete(entry.id)}
                                className="text-[11.5px] font-bold text-[#b23a3a]"
                              >
                                {busy === entry.id ? "…" : "Confirmer"}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDelete(entry.id)}
                                className="text-[11.5px] font-bold text-[#b23a3a]"
                              >
                                Supprimer
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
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