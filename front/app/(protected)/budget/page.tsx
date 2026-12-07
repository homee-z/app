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
import { Button } from "@/components/ui/Button";
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ProgressBar } from "@/components/ui/loading/ProgressBar";

const todayIso = () => new Date().toISOString().slice(0, 10);

const MONTHS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

const DOT_COLORS = [
  "var(--brand)",
  "var(--success-bright)",
  "var(--chart-blue)",
  "var(--chart-violet)",
  "var(--danger)",
  "var(--chart-olive)",
  "var(--chart-teal)",
];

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
  const [hasLoaded, setHasLoaded] = useState(false);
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
      setHasLoaded(true);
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

  async function handleRetry() {
    setLoading(true);
    await load();
  }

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
    return <p className="px-5 py-12 text-[14px] text-ink-faint">Chargement…</p>;
  }

  if (error && !hasLoaded) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-5 py-12 text-center">
        <p role="alert" className="text-[14px] text-danger">
          {error}
        </p>
        <Button onClick={() => void handleRetry()} size="compact">
          Réessayer
        </Button>
      </div>
    );
  }

  return (
    <div>
      <main className="mx-auto flex w-full max-w-[1100px] flex-col gap-[22px] px-5 pb-12 pt-7 lg:gap-7 lg:px-6 lg:pb-20 lg:pt-12">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-[21px] font-extrabold text-ink lg:text-[26px]">
            Budget
          </h1>
          <Button
            onClick={openCreate}
            size="compact"
          >
            + Ajouter une dépense
          </Button>
        </div>

        {error && (
          <p role="alert" className="rounded-[12px] border border-danger-line bg-white px-4 py-3 text-[13px] text-danger">
            {error}
          </p>
        )}

        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setCursor((c) => (c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }))}
            className="rounded-full border border-line bg-white px-3 py-1.5 text-[14px] font-bold text-ink hover:bg-surface"
            aria-label="Mois précédent"
          >
            ←
          </button>
          <span className="text-[15px] font-extrabold text-ink">{monthLabel}</span>
          <button
            type="button"
            onClick={() => setCursor((c) => (c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }))}
            className="rounded-full border border-line bg-white px-3 py-1.5 text-[14px] font-bold text-ink hover:bg-surface"
            aria-label="Mois suivant"
          >
            →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <Card>
              <span className="text-[13px] font-semibold text-ink-faint">Dépensé en {MONTHS[cursor.month].toLowerCase()}</span>
              <p className="mt-1 font-display text-[28px] font-extrabold text-ink">{formatAmount(monthTotal)}</p>
            </Card>

            <Card className="flex flex-col gap-3">
              <h2 className="text-[14px] font-extrabold text-ink">Par catégorie</h2>
              {byCategory.length === 0 ? (
                <p className="text-[13px] text-ink-faint">Aucune dépense ce mois-ci</p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {byCategory.map((c, i) => (
                    <li key={c.key} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="flex items-center gap-2 font-semibold text-ink">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: DOT_COLORS[i % DOT_COLORS.length] }}
                          />
                          {c.label}
                        </span>
                        <span className="font-bold text-ink">{formatAmount(c.amount)}</span>
                      </div>
                      <ProgressBar
                        value={c.amount}
                        max={monthTotal}
                        color={DOT_COLORS[i % DOT_COLORS.length]}
                        label={`Part de ${c.label} dans le mois`}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="flex flex-col gap-3">
              <h2 className="text-[14px] font-extrabold text-ink">Qui a payé</h2>
              {byMember.length === 0 ? (
                <p className="text-[13px] text-ink-faint">Aucune dépense ce mois-ci</p>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {byMember.map((m) => (
                    <li key={m.userId} className="flex items-center justify-between text-[13px]">
                      <span className="font-semibold text-ink">{m.name}</span>
                      <span className="font-bold text-ink">{formatAmount(m.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[14px] font-extrabold text-ink">Historique</h2>
              <span className="text-[12.5px] text-ink-faint">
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
                    activeCategoryFilter === c.key ? "bg-ink text-white" : "bg-surface-muted text-ink-faint"                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {historiqueGroups.length === 0 ? (
              <p className="py-6 text-center text-[13.5px] text-ink-faint">Aucune dépense pour cette période</p>
            ) : (
              <div className="flex flex-col gap-4">
                {historiqueGroups.map(([dayKey, dayEntries]) => (
                  <div key={dayKey} className="flex flex-col gap-2">
                    <p className="text-[11px] font-bold tracking-wide text-ink-faint">{dayLabel(dayKey)}</p>
                    <ul className="flex flex-col gap-2">
                      {dayEntries.map((entry) => (
                        <li
                          key={entry.id}
                          className="flex flex-wrap items-center gap-3 rounded-[12px] bg-surface p-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-bold text-ink">{entry.label}</p>
                            <p className="text-[11.5px] text-ink-faint">
                              {memberName(entry.createdById)}
                              {entry.category && ` · ${entry.category}`}
                            </p>
                          </div>
                          <span className="text-[13.5px] font-bold text-ink">{formatAmount(entry.amount)}</span>
                          <div className="flex items-center gap-2.5">
                            <Button
                              onClick={() => openEdit(entry)}
                              variant="link" size="text" className="text-[11.5px]"
                            >
                              Modifier
                            </Button>
                            {confirmDelete === entry.id ? (
                              <Button
                                disabled={busy === entry.id}
                                onClick={() => handleDelete(entry.id)}
                                variant="link-danger" size="text" className="text-[11.5px]"
                              >
                                {busy === entry.id ? "…" : "Confirmer"}
                              </Button>
                            ) : (
                              <Button
                                onClick={() => setConfirmDelete(entry.id)}
                                variant="link-danger" size="text" className="text-[11.5px]"
                              >
                                Supprimer
                              </Button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </Card>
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
            <h2 id="budget-modal-title" className="font-display text-[17px] font-extrabold text-ink">
              {modal === "create" ? "Ajouter une dépense" : "Modifier la dépense"}
            </h2>
            <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
              <Input
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                maxLength={200}
                placeholder="Libellé"
                aria-label="Libellé"
                variant="field"
              />
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="Montant (€)"
                aria-label="Montant"
                variant="field"
              />
              <Input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                maxLength={100}
                placeholder="Catégorie (optionnel)"
                aria-label="Catégorie"
                variant="field"
              />
              <Input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                aria-label="Date"
                variant="field"
              />
              <div className="flex gap-2.5">
                <Button
                  type="submit"
                  disabled={busy === "submit"}
                  size="form" className="flex-1"
                >
                  {busy === "submit" ? "…" : "Enregistrer"}
                </Button>
                <Button variant="outline" size="sm" onClick={() => setModal(null)}>
                  Annuler
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
