import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

export default function RecipesPage() {
  return (
    <main className="mx-auto flex w-full max-w-[960px] flex-col gap-6 px-5 pb-16 pt-7 lg:px-6 lg:pt-12">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-[24px] font-extrabold tracking-tight text-ink sm:text-[28px]">
          Recettes
        </h1>
        <p className="text-sm text-ink-soft">
          Planifiez vos repas et partagez les recettes favorites du foyer.
        </p>
      </header>

      <div className="rounded-3xl border border-line bg-white shadow-sm">
        <EmptyState
          icon={<UtensilsCrossed size={24} aria-hidden />}
          title="Bientôt disponible"
          message="Le module Recettes est en cours de préparation. En attendant, vous pouvez gérer vos listes de courses."
          action={
            <div className="mt-3 flex flex-wrap justify-center gap-2.5">
              <Link
                href="/courses"
                className="inline-flex h-10 items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
              >
                Voir les courses
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-line bg-white px-4 text-sm font-bold text-ink-strong transition-colors hover:bg-surface"
              >
                Retour au tableau de bord
              </Link>
            </div>
          }
        />
      </div>
    </main>
  );
}
