import type { ReactNode } from "react";

interface EssentialBlock {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  bullets: string[];
  visual: ReactNode;
}

function PhoneMockup({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`hover-lift flex aspect-[6/13] w-[200px] flex-col justify-between rounded-[32px] border-[6px] border-ink bg-white p-3 shadow-[0_24px_48px_rgba(32,36,27,0.18)] ${className}`}
    >
      <div className="mx-auto mb-2.5 h-1.5 w-14 shrink-0 rounded-full bg-line-sand" />
      <div className="flex flex-1 flex-col justify-between">{children}</div>
    </div>
  );
}

function CalendarVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto w-full max-w-[540px] py-2"
    >
      <div className="pointer-events-none absolute -right-6 -top-4 h-40 w-40 rounded-full bg-brand-soft/70 blur-xl" />
      <div className="hover-lift relative rounded-3xl border border-line-warm bg-white p-5 shadow-[0_18px_40px_rgba(32,36,27,0.07)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-pale pb-3.5">
          <div>
            <p className="font-heading text-sm font-extrabold text-ink">
              ← Novembre · Semaine 45 →
            </p>
            <div className="mt-1 flex items-center gap-2 text-[10.5px] font-semibold text-muted">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-brand-dark" />
                Événements
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-success-mid" />
                Corvées
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-ink" />
                Rappels
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-surface-warm p-1 text-[11px] font-bold">
            <span className="rounded-lg px-2 py-1 text-muted">Mois</span>
            <span className="rounded-lg bg-white px-2.5 py-1 text-ink shadow-2xs">
              Semaine
            </span>
            <span className="rounded-lg px-2 py-1 text-muted">Jour</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-surface-warm p-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Mar · 2 nov
            </p>
            <div className="mt-2.5 flex flex-col gap-2">
              <div className="rounded-xl border-l-2 border-brand-dark bg-white p-2.5 shadow-2xs">
                <p className="text-[11px] font-bold text-brand-dark">16h30</p>
                <p className="text-xs font-bold text-ink">Pédiatre · Léo</p>
                <p className="text-[11px] text-muted">Avec Camille</p>
              </div>
              <div className="rounded-xl border-l-2 border-ink bg-white p-2 shadow-2xs">
                <p className="text-[11px] font-bold text-ink">20h00 · Rappel</p>
                <p className="text-xs font-semibold text-ink">Tri sélectif</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-brand/25 bg-brand-soft/35 p-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-brand-dark">
                Mer · 3 nov
              </p>
              <span className="rounded-full bg-brand-dark px-2 py-0.5 text-[9.5px] font-bold text-white">
                Aujourd&apos;hui
              </span>
            </div>
            <div className="mt-2.5 flex flex-col gap-2">
              <div className="rounded-xl border-l-2 border-brand-dark bg-white p-2.5 shadow-2xs">
                <p className="text-[11px] font-bold text-brand-dark">17h30</p>
                <p className="text-xs font-bold text-ink">Basket · Léo</p>
              </div>
              <div className="rounded-xl border-l-2 border-success-mid bg-white p-2.5 shadow-2xs">
                <p className="text-[11px] font-bold text-success-deep">Corvée</p>
                <p className="text-xs font-bold text-ink">Arroser les plantes</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-surface-warm p-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Jeu · 4 nov
            </p>
            <div className="mt-2.5 rounded-xl border-l-2 border-brand-dark bg-white p-2.5 shadow-2xs">
              <p className="text-[11px] font-bold text-brand-dark">09h00</p>
              <p className="text-xs font-bold text-ink">Sortie musée</p>
              <p className="text-[11px] text-muted">Pique-nique · École</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ChoresVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto w-full max-w-[540px] py-2"
    >
      <div className="pointer-events-none absolute inset-4 rounded-[44%_56%_50%_50%/50%_45%_55%_50%] bg-brand-soft/60 blur-lg" />

      <div className="hover-lift relative rounded-3xl border border-line-warm bg-white p-5 shadow-[0_18px_40px_rgba(32,36,27,0.07)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-pale pb-3.5">
          <div>
            <p className="font-heading text-sm font-extrabold text-ink">
              Corvées
            </p>
            <p className="text-xs text-muted">
              Semaine en cours · 6 corvées · 2 terminées
            </p>
          </div>
          <span className="rounded-xl bg-brand-dark px-3 py-1.5 text-[11px] font-bold text-white">
            + Ajouter
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-2 rounded-2xl bg-surface-warm p-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink">
                <span className="h-2 w-2 rounded-full bg-muted" />
                À faire
              </span>
              <span className="text-[11px] font-bold text-muted">2</span>
            </div>
            <div className="rounded-xl border border-line-warm bg-white p-2.5 shadow-2xs">
              <p className="text-xs font-bold text-ink">Passer l&apos;aspirateur</p>
              <div className="mt-2 flex items-center justify-between text-[10.5px]">
                <span className="rounded-full bg-surface-cream px-2 py-0.5 font-semibold text-ink">
                  Thomas
                </span>
                <span className="text-muted">Salon</span>
              </div>
            </div>
            <div className="rounded-xl border border-line-warm bg-white p-2.5 shadow-2xs">
              <p className="text-xs font-bold text-ink">Trier le courrier</p>
              <div className="mt-2 flex items-center justify-between text-[10.5px]">
                <span className="rounded-full bg-surface-cream px-2 py-0.5 font-semibold text-ink">
                  Camille
                </span>
                <span className="text-muted">Entrée</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 rounded-2xl bg-surface-warm p-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink">
                <span className="h-2 w-2 rounded-full bg-brand-dark" />
                En cours
              </span>
              <span className="text-[11px] font-bold text-muted">1</span>
            </div>
            <div className="rounded-xl border border-brand/30 bg-white p-2.5 shadow-xs">
              <p className="text-xs font-bold text-ink">Arroser les plantes</p>
              <div className="mt-2 flex items-center justify-between text-[10.5px]">
                <span className="rounded-full bg-brand-soft px-2 py-0.5 font-bold text-brand-dark">
                  Léo
                </span>
                <span className="font-semibold text-brand-dark">Ce soir</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 rounded-2xl bg-surface-warm p-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink">
                <span className="h-2 w-2 rounded-full bg-success-mid" />
                Terminées
              </span>
              <span className="text-[11px] font-bold text-muted">2</span>
            </div>
            <div className="rounded-xl border border-line-warm bg-white/90 p-2.5">
              <p className="text-xs font-medium text-muted line-through">
                Sortir les poubelles
              </p>
              <span className="mt-1.5 inline-block rounded-full bg-success-mist px-2 py-0.5 text-[10px] font-bold text-success-deep">
                ✓ Léo
              </span>
            </div>
            <div className="rounded-xl border border-line-warm bg-white/90 p-2.5">
              <p className="text-xs font-medium text-muted line-through">
                Vider le lave-vaisselle
              </p>
              <span className="mt-1.5 inline-block rounded-full bg-success-mist px-2 py-0.5 text-[10px] font-bold text-success-deep">
                ✓ Camille
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function GroceriesVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex w-full max-w-[460px] items-center justify-center py-4"
    >
      <div className="pointer-events-none absolute h-64 w-64 rounded-full bg-brand-soft/75" />

      <PhoneMockup className="relative">
        <div>
          <div className="border-b border-line-pale pb-2">
            <p className="text-[9.5px] font-semibold text-muted">
              ← Listes de courses
            </p>
            <p className="mt-0.5 font-heading text-[12px] font-extrabold text-ink">
              Courses semaine
            </p>
          </div>

          <div className="mt-2 flex items-center gap-1.5">
            <div className="flex-1 rounded-lg border border-line-linen bg-surface-light px-2 py-1 text-[9.5px] text-muted">
              Nom de l&apos;item
            </div>
            <span className="rounded-lg bg-brand-dark px-2 py-1 text-[9.5px] font-bold text-white">
              + Ajouter
            </span>
          </div>

          <div className="my-2.5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between rounded-xl border border-brand/30 bg-brand-soft/25 px-2.5 py-2">
              <div className="flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded border-2 border-brand" />
                <span className="text-[10.5px] font-bold text-ink">
                  Lait d&apos;avoine
                </span>
              </div>
              <span className="rounded-full bg-white px-1.5 py-0.5 text-[9px] font-bold text-muted">
                ×2
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-line-soft bg-white px-2.5 py-2">
              <div className="flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded border-2 border-line-taupe" />
                <span className="text-[10.5px] font-semibold text-ink">
                  Carottes bio
                </span>
              </div>
              <span className="text-[9px] text-muted">1 kg</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-surface-warm px-2.5 py-1.5">
              <div className="flex items-center gap-2">
                <span className="flex h-3.5 w-3.5 items-center justify-center rounded bg-success-mid text-[8px] font-bold text-white">
                  ✓
                </span>
                <span className="text-[10px] text-muted line-through">
                  Pain complet
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-surface-warm px-2.5 py-1.5">
              <div className="flex items-center gap-2">
                <span className="flex h-3.5 w-3.5 items-center justify-center rounded bg-success-mid text-[8px] font-bold text-white">
                  ✓
                </span>
                <span className="text-[10px] text-muted line-through">
                  Tomates cerises
                </span>
              </div>
            </div>
          </div>
        </div>

        <p className="text-center text-[9.5px] font-semibold text-muted">
          2 articles restants · 2 cochés
        </p>
      </PhoneMockup>

      <div className="absolute -left-2 bottom-10 hidden rounded-2xl border border-line-warm bg-white px-3.5 py-2 shadow-md sm:block">
        <p className="text-[10px] font-bold text-brand-dark">Liste partagée</p>
        <p className="text-xs font-bold text-ink">+ Beurre demi-sel</p>
      </div>
    </div>
  );
}

function BudgetVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto w-full max-w-[500px] py-2"
    >
      <div className="pointer-events-none absolute -bottom-4 -left-4 h-36 w-36 rounded-full bg-brand-soft/75 blur-xl" />

      <div className="hover-lift relative rounded-3xl border border-line-warm bg-white p-6 shadow-[0_18px_40px_rgba(32,36,27,0.07)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-pale pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              Dépensé en novembre
            </p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-ink">
              1 140,00 €
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-line-warm bg-surface-warm px-3 py-1 text-xs font-bold text-ink">
              ← Novembre →
            </span>
            <span className="rounded-xl bg-brand-dark px-3 py-1.5 text-[11px] font-bold text-white">
              + Ajouter
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3.5">
          <p className="text-xs font-extrabold text-ink">Par catégorie</p>
          <div>
            <div className="flex justify-between text-xs font-bold text-ink">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-brand-dark" />
                Alimentation &amp; courses
              </span>
              <span>480,00 €</span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line-cream">
              <div className="h-full w-[42%] rounded-full bg-brand-dark" />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-ink">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-success-mid" />
                Maison &amp; factures
              </span>
              <span>440,00 €</span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line-cream">
              <div className="h-full w-[39%] rounded-full bg-success-mid" />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-ink">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-ink" />
                Activités &amp; sorties
              </span>
              <span>220,00 €</span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line-cream">
              <div className="h-full w-[19%] rounded-full bg-ink" />
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line-pale pt-4 text-xs">
          <div className="rounded-xl bg-surface-warm px-3 py-2">
            <p className="font-bold text-ink">Courses marché</p>
            <p className="text-[11px] text-muted">Camille · 46,80 €</p>
          </div>
          <div className="rounded-xl bg-surface-warm px-3 py-2">
            <p className="font-bold text-ink">Cantine école</p>
            <p className="text-[11px] text-muted">Thomas · 64,00 €</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function RemindersVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex w-full max-w-[500px] flex-col gap-3 py-2"
    >
      <div className="pointer-events-none absolute -right-4 top-2 h-44 w-44 rounded-full bg-brand-soft/80" />
      <div className="pointer-events-none absolute bottom-0 left-4 h-28 w-28 rounded-[45%_55%_60%_40%/50%_45%_55%_50%] bg-canvas" />

      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-xl bg-white p-1 text-[11px] font-bold shadow-2xs">
          <span className="rounded-lg bg-brand-soft px-2.5 py-1 text-brand-dark">
            Tous
          </span>
          <span className="rounded-lg px-2.5 py-1 text-muted">Une fois</span>
          <span className="rounded-lg px-2.5 py-1 text-muted">Récurrents</span>
        </div>
        <span className="rounded-full border border-line-warm bg-white px-3 py-1 text-[11px] font-semibold text-ink shadow-2xs">
          Tous les membres
        </span>
      </div>

      <p className="relative pl-1 text-[11px] font-extrabold uppercase tracking-wider text-muted">
        Aujourd&apos;hui
      </p>

      <div className="hover-lift relative flex items-center justify-between gap-4 rounded-2xl border border-brand/30 bg-white p-4 shadow-md">
        <div className="flex items-center gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-dark">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
          </span>
          <div>
            <p className="text-sm font-extrabold text-ink">
              Sortir le bac de tri sélectif
            </p>
            <p className="text-xs text-muted">
              20h00 · Chaque semaine · 15 min avant
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center -space-x-1.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-brand-soft text-[10px] font-bold text-brand-dark">
            T
          </span>
          <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-surface-cream text-[10px] font-bold text-ink">
            L
          </span>
        </div>
      </div>

      <p className="relative pl-1 pt-1 text-[11px] font-extrabold uppercase tracking-wider text-muted">
        Demain
      </p>

      <div className="hover-lift relative flex items-center justify-between gap-4 rounded-2xl border border-line-warm bg-white/95 p-4 shadow-sm">
        <div className="flex items-center gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-warm text-ink">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
          </span>
          <div>
            <p className="text-sm font-bold text-ink">
              Signer l&apos;autorisation de sortie
            </p>
            <p className="text-xs text-muted">08h00 · Une fois · La veille</p>
          </div>
        </div>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-cream text-[10px] font-bold text-ink">
          C
        </span>
      </div>
    </div>
  );
}

function MessagingVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto w-full max-w-[660px] pb-4 lg:pb-20"
    >
      {/* Wireframe PC / Navigateur fidèle à /chat */}
      <div className="hover-lift overflow-hidden rounded-2xl border border-line-sand bg-white shadow-[0_18px_40px_rgba(32,36,27,0.08)]">
        <div className="flex items-center justify-between border-b border-line-cream bg-surface-warm px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-brand/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-stone" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-stone" />
          </div>
          <div className="rounded-md border border-line-warm bg-white px-4 py-0.5 text-[11px] font-medium text-muted">
            home-ez.app/chat
          </div>
          <div className="w-8" />
        </div>

        <div className="flex min-h-[290px] flex-col justify-between p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-line-pale pb-2.5">
            <p className="font-heading text-sm font-extrabold text-ink">
              Chat du foyer
            </p>
            <span className="text-[11px] font-semibold text-muted">
              Foyer Martin
            </span>
          </div>

          <div className="my-3 flex flex-col gap-3">
            <div className="flex items-end gap-2 self-start">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[11px] font-bold text-brand-dark">
                C
              </span>
              <div className="max-w-[280px] rounded-2xl bg-surface-warm px-3.5 py-2.5">
                <p className="text-[10.5px] font-bold text-muted">Camille</p>
                <p className="text-xs leading-snug text-ink">
                  J&apos;ai ajouté le lait d&apos;avoine et les tomates à la
                  liste de courses.
                </p>
                <p className="mt-1 text-[10px] text-muted">18:10</p>
              </div>
            </div>

            <div className="flex items-end gap-2 self-end">
              <div className="max-w-[260px] rounded-2xl bg-brand-dark px-3.5 py-2.5 text-white">
                <p className="text-xs leading-snug">
                  Parfait, j&apos;y passe en rentrant vers 18h15 !
                </p>
                <p className="mt-1 text-[10px] text-white/75">18:12</p>
              </div>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">
                T
              </span>
            </div>

            <div className="flex items-end gap-2 self-start">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-success-mist text-[11px] font-bold text-success-deep">
                L
              </span>
              <div className="max-w-[240px] rounded-2xl bg-surface-warm px-3.5 py-2.5">
                <p className="text-[10.5px] font-bold text-muted">Léo</p>
                <p className="text-xs leading-snug text-ink">
                  Je finis mes devoirs et je sors les poubelles.
                </p>
                <p className="mt-1 text-[10px] text-muted">18:14</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-line-linen bg-surface-light px-3 py-2">
            <span className="text-[11px] text-muted">
              Écrire un message…
            </span>
            <span className="rounded-lg bg-brand-dark px-3 py-1 text-[10.5px] font-bold text-white">
              Envoyer
            </span>
          </div>
        </div>
      </div>

      {/* Téléphone superposé avec le même ratio exact 19,5:9 (6/13) */}
      <PhoneMockup className="mx-auto mt-6 lg:absolute lg:bottom-0 lg:right-0 lg:mt-0">
        <div>
          <div className="border-b border-line-pale pb-2">
            <p className="font-heading text-[11px] font-extrabold text-ink">
              Chat du foyer
            </p>
          </div>

          <div className="my-2.5 flex flex-col gap-2">
            <div className="max-w-[90%] self-start rounded-xl bg-surface-warm px-2.5 py-1.5">
              <p className="text-[9px] font-bold text-muted">Camille</p>
              <p className="text-[10.5px] leading-snug text-ink">
                Tu peux prendre du pain aussi ?
              </p>
              <p className="mt-0.5 text-[8.5px] text-muted">18:15</p>
            </div>

            <div className="max-w-[85%] self-end rounded-xl bg-brand-dark px-2.5 py-1.5 text-white">
              <p className="text-[10.5px] leading-snug">
                C&apos;est noté sur la liste ! ✓
              </p>
              <p className="mt-0.5 text-[8.5px] text-white/75">18:16</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-line-linen bg-surface-light px-2.5 py-1.5">
          <span className="text-[9.5px] text-muted">Écrire un message…</span>
          <span className="rounded-md bg-brand-dark px-1.5 py-0.5 text-[8.5px] font-bold text-white">
            Envoyer
          </span>
        </div>
      </PhoneMockup>
    </div>
  );
}

const ESSENTIAL_BLOCKS: EssentialBlock[] = [
  {
    id: "calendrier",
    eyebrow: "Calendrier familial partagé",
    title: "Toute la semaine du foyer visible en un clin d'œil.",
    description:
      "Chaque membre visualise les rendez-vous médicaux, sorties scolaires, entraînements et disponibilités de la semaine au même endroit, sans avoir à tout répéter.",
    bullets: [
      "Code couleur clair par membre ou pour toute la famille",
      "Rendez-vous synchronisés entre parents, enfants et colocataires",
      "Vue claire sur les temps forts de la semaine",
    ],
    visual: <CalendarVisual />,
  },
  {
    id: "corvees",
    eyebrow: "Répartition des tâches & corvées",
    title: "Chacun sa part à la maison, sans relancer dix fois.",
    description:
      "Attribuez les tâches ménagères selon les rôles du foyer, suivez ce qui est terminé et rendez l'organisation quotidienne plus juste pour tout le monde.",
    bullets: [
      "Attribution claire par membre du foyer ou par colocation",
      "Avancement visible en direct dès qu'une tâche est cochée",
      "Règles simples adaptées aux parents, enfants et invités",
    ],
    visual: <ChoresVisual />,
  },
  {
    id: "courses",
    eyebrow: "Listes de courses collaboratives",
    title: "Une liste toujours à jour quand quelqu'un passe au magasin.",
    description:
      "Ajoutez un produit dès qu'il vient à manquer à la maison : la liste partagée se met à jour instantanément pour éviter les achats en double ou les oublis.",
    bullets: [
      "Plusieurs listes selon vos habitudes (semaine, marché, pharmacie)",
      "Ajout rapide par n'importe quel membre du foyer",
      "Validation en un geste directement depuis les rayons",
    ],
    visual: <GroceriesVisual />,
  },
  {
    id: "budget",
    eyebrow: "Budget commun du foyer",
    title: "Des dépenses partagées claires, sans tableur compliqué.",
    description:
      "Centralisez les dépenses de la maison et gardez une vision sereine des frais du mois par catégorie, en famille comme en colocation.",
    bullets: [
      "Suivi simple des courses, factures et sorties du mois",
      "Répartition par catégories pour repérer l'essentiel",
      "Consultable à tout moment par les membres autorisés",
    ],
    visual: <BudgetVisual />,
  },
  {
    id: "rappels",
    eyebrow: "Rappels du quotidien",
    title: "Ne laissez plus passer un papier d'école ou une échéance.",
    description:
      "Programmez des rappels pour les rendez-vous importants, les routines du matin et du soir ou les petites missions de la semaine.",
    bullets: [
      "Alertes ciblées au bon moment de la journée",
      "Rappels ponctuels ou récurrents pour les routines",
      "Idéal pour soulager la mémoire de toute la famille",
    ],
    visual: <RemindersVisual />,
  },
  {
    id: "messagerie",
    eyebrow: "Messagerie familiale",
    title: "Échangez au calme sur ordinateur comme sur téléphone.",
    description:
      "Plus besoin de chercher qui passe chercher le pain ou à quelle heure finit l'entraînement au milieu de dix conversations externes. La messagerie intégrée relie directement les échanges de la famille à vos listes de courses, rappels et corvées.",
    bullets: [
      "Espace privé réservé uniquement aux membres du foyer",
      "Synchronisation continue entre navigateur PC et mobile",
      "Idéal pour les familles nombreuses comme pour les colocations",
    ],
    visual: <MessagingVisual />,
  },
];

export default function EssentialsShowcase() {
  return (
    <div className="mt-14 flex flex-col gap-16 md:gap-20">
      {ESSENTIAL_BLOCKS.map((item, index) => {
        const visualOnLeft = index % 2 === 1;

        return (
          <article
            key={item.id}
            id={item.id}
            className="grid scroll-mt-24 grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12"
          >
            <div
              className={`flex flex-col gap-5 lg:col-span-5 ${
                visualOnLeft ? "lg:order-2" : "lg:order-1"
              }`}
            >
              <p className="text-xs font-extrabold uppercase tracking-widest text-brand-dark">
                {item.eyebrow}
              </p>
              <h3 className="font-heading text-[26px] font-extrabold leading-tight text-ink md:text-[32px]">
                {item.title}
              </h3>
              <p className="text-[15.5px] leading-relaxed text-muted">
                {item.description}
              </p>
              <ul className="flex flex-col gap-2.5 text-[14.5px] text-ink">
                {item.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full bg-brand"
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              className={`lg:col-span-7 ${
                visualOnLeft ? "lg:order-1" : "lg:order-2"
              }`}
            >
              {item.visual}
            </div>
          </article>
        );
      })}
    </div>
  );
}
