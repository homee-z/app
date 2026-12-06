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
              Semaine du foyer · Novembre
            </p>
            <p className="text-xs text-muted">4 membres · 6 événements</p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold">
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-brand-dark">
              Camille
            </span>
            <span className="rounded-full bg-line-mist px-2.5 py-0.5 text-ink">
              Thomas
            </span>
            <span className="rounded-full bg-success-mist px-2.5 py-0.5 text-success-deep">
              Léo
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-surface-warm p-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Mardi 2
            </p>
            <div className="mt-2.5 rounded-xl bg-white p-2.5 shadow-2xs">
              <p className="text-[11px] font-bold text-brand-dark">16h30</p>
              <p className="text-xs font-bold text-ink">Pédiatre · Léo</p>
              <p className="text-[11px] text-muted">Avec Camille</p>
            </div>
          </div>

          <div className="rounded-2xl border border-brand/25 bg-brand-soft/35 p-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-brand-dark">
              Mercredi 3
            </p>
            <div className="mt-2.5 flex flex-col gap-2">
              <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                <p className="text-[11px] font-bold text-brand-dark">17h30</p>
                <p className="text-xs font-bold text-ink">Basket · Léo</p>
              </div>
              <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                <p className="text-[11px] font-bold text-ink">19h30</p>
                <p className="text-xs font-bold text-ink">Dîner famille</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-surface-warm p-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Jeudi 4
            </p>
            <div className="mt-2.5 rounded-xl bg-white p-2.5 shadow-2xs">
              <p className="text-[11px] font-bold text-success-deep">09h00</p>
              <p className="text-xs font-bold text-ink">Sortie musée</p>
              <p className="text-[11px] text-muted">Pique-nique</p>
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
      className="relative mx-auto flex w-full max-w-[500px] flex-col gap-3 py-4"
    >
      <div className="pointer-events-none absolute inset-4 rounded-[44%_56%_50%_50%/50%_45%_55%_50%] bg-brand-soft/65" />

      <div className="hover-lift relative flex items-center justify-between rounded-2xl border border-line-warm bg-white px-5 py-3.5 shadow-sm">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted">
            Semaine en cours
          </p>
          <p className="font-heading text-base font-extrabold text-ink">
            4 corvées terminées sur 6
          </p>
        </div>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft font-heading text-sm font-extrabold text-brand-dark">
          67 %
        </span>
      </div>

      <div className="hover-lift relative ml-0 flex items-center justify-between rounded-2xl border border-line-warm bg-white/95 px-4 py-3 shadow-xs sm:ml-6">
        <div className="flex items-center gap-3">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-success-mid text-xs font-bold text-white">
            ✓
          </span>
          <span className="text-sm font-medium text-muted line-through">
            Sortir les poubelles de tri
          </span>
        </div>
        <span className="rounded-full bg-surface-cream px-3 py-1 text-xs font-bold text-ink">
          Léo
        </span>
      </div>

      <div className="hover-lift relative mr-0 flex items-center justify-between rounded-2xl border border-brand/30 bg-white px-4 py-3.5 shadow-md sm:mr-6">
        <div className="flex items-center gap-3">
          <span className="h-6 w-6 rounded-lg border-2 border-brand" />
          <span className="text-sm font-bold text-ink">
            Arroser les plantes du salon
          </span>
        </div>
        <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand-dark">
          Thomas · Ce soir
        </span>
      </div>

      <div className="hover-lift relative ml-0 flex items-center justify-between rounded-2xl border border-line-warm bg-white/95 px-4 py-3 shadow-xs sm:ml-4">
        <div className="flex items-center gap-3">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-success-mid text-xs font-bold text-white">
            ✓
          </span>
          <span className="text-sm font-medium text-muted line-through">
            Vider le lave-vaisselle
          </span>
        </div>
        <span className="rounded-full bg-surface-cream px-3 py-1 text-xs font-bold text-ink">
          Camille
        </span>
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
          <div className="flex items-center justify-between border-b border-line-pale pb-2">
            <div>
              <p className="font-heading text-[11px] font-extrabold text-ink">
                Courses semaine
              </p>
              <p className="text-[9.5px] text-muted">Foyer Martin</p>
            </div>
            <span className="rounded-full bg-success-mist px-2 py-0.5 text-[9px] font-bold text-success-deep">
              2 / 5 pris
            </span>
          </div>

          <div className="my-2.5 flex flex-col gap-2">
            <div className="flex items-center justify-between rounded-xl bg-surface-warm px-2.5 py-2">
              <span className="text-[10.5px] text-muted line-through">
                Pain complet
              </span>
              <span className="text-[10px] font-bold text-success-deep">✓</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-surface-warm px-2.5 py-2">
              <span className="text-[10.5px] text-muted line-through">
                Tomates cerises
              </span>
              <span className="text-[10px] font-bold text-success-deep">✓</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-brand/30 bg-brand-soft/25 px-2.5 py-2">
              <div>
                <p className="text-[10.5px] font-bold text-ink">
                  Lait d&apos;avoine
                </p>
                <p className="text-[9px] text-muted">×2 · Camille</p>
              </div>
              <span className="h-3.5 w-3.5 rounded border-2 border-brand" />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-line-soft bg-white px-2.5 py-2">
              <span className="text-[10.5px] font-semibold text-ink">
                Carottes bio
              </span>
              <span className="h-3.5 w-3.5 rounded border-2 border-line-taupe" />
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-brand-dark py-1.5 text-center text-[10px] font-bold text-white">
          + Ajouter un produit
        </div>
      </PhoneMockup>

      <div className="absolute -left-2 bottom-10 hidden rounded-2xl border border-line-warm bg-white px-3.5 py-2 shadow-md sm:block">
        <p className="text-[10px] font-bold text-brand-dark">Mis à jour</p>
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
        <div className="flex items-baseline justify-between gap-4 border-b border-line-pale pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              Dépenses du mois
            </p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-ink">
              1 140 €{" "}
              <span className="text-sm font-semibold text-muted">
                / 1 500 €
              </span>
            </p>
          </div>
          <span className="rounded-full bg-success-mist px-3 py-1 text-xs font-bold text-success-deep">
            360 € restants
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-3.5">
          <div>
            <div className="flex justify-between text-xs font-bold text-ink">
              <span>Alimentation &amp; courses</span>
              <span>480 €</span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line-cream">
              <div className="h-full w-3/4 rounded-full bg-brand-dark" />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-ink">
              <span>Maison &amp; factures</span>
              <span>440 €</span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line-cream">
              <div className="h-full w-2/3 rounded-full bg-ink" />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-ink">
              <span>Activités &amp; sorties</span>
              <span>220 €</span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line-cream">
              <div className="h-full w-2/5 rounded-full bg-success-mid" />
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line-pale pt-4 text-xs">
          <div className="rounded-xl bg-surface-warm px-3 py-2">
            <p className="font-bold text-ink">Courses marché</p>
            <p className="text-[11px] text-muted">Camille · -46,80 €</p>
          </div>
          <div className="rounded-xl bg-surface-warm px-3 py-2">
            <p className="font-bold text-ink">Cantine école</p>
            <p className="text-[11px] text-muted">Thomas · -64,00 €</p>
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
      className="relative mx-auto flex w-full max-w-[480px] flex-col gap-3.5 py-4"
    >
      <div className="pointer-events-none absolute -right-4 top-2 h-44 w-44 rounded-full bg-brand-soft/80" />
      <div className="pointer-events-none absolute bottom-0 left-4 h-28 w-28 rounded-[45%_55%_60%_40%/50%_45%_55%_50%] bg-canvas" />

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
              Chaque mardi à 20h00 · Thomas &amp; Léo
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-brand-soft px-3 py-1 text-[11px] font-bold text-brand-dark">
          Ce soir
        </span>
      </div>

      <div className="hover-lift relative flex items-center justify-between gap-4 rounded-2xl border border-line-warm bg-white/95 p-4 shadow-sm sm:ml-8">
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
            <p className="text-xs text-muted">Demain à 08h00 · Camille</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-surface-cream px-3 py-1 text-[11px] font-semibold text-muted">
          Demain
        </span>
      </div>

      <div className="hover-lift relative flex items-center justify-between gap-4 rounded-2xl border border-line-warm bg-white/95 p-4 shadow-xs sm:mr-6">
        <div className="flex items-center gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-mist text-success-deep">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 12 5 5L20 7" />
            </svg>
          </span>
          <div>
            <p className="text-sm font-bold text-ink">
              Préparer le sac de basket
            </p>
            <p className="text-xs text-muted">Mercredi 16h30 · Foyer</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-surface-cream px-3 py-1 text-[11px] font-semibold text-muted">
          Répété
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
      {/* Wireframe PC / Navigateur */}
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

        <div className="grid min-h-[290px] grid-cols-12">
          <div className="col-span-4 hidden flex-col justify-between border-r border-line-cream bg-surface-light p-3.5 sm:flex">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-heading text-xs font-extrabold text-ink">
                  Foyer Martin
                </span>
                <span className="h-2 w-2 rounded-full bg-success-mid" />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="rounded-xl bg-brand-soft/65 px-2.5 py-2">
                  <p className="text-[11px] font-bold text-brand-dark">
                    # Salon familial
                  </p>
                  <p className="truncate text-[10px] text-muted">
                    Thomas : J&apos;y passe à 18h
                  </p>
                </div>
                <div className="rounded-xl px-2.5 py-2">
                  <p className="text-[11px] font-semibold text-ink">
                    # Courses &amp; repas
                  </p>
                  <p className="truncate text-[10px] text-muted">
                    3 articles ajoutés
                  </p>
                </div>
                <div className="rounded-xl px-2.5 py-2">
                  <p className="text-[11px] font-semibold text-ink">
                    # Planning école
                  </p>
                  <p className="truncate text-[10px] text-muted">
                    Sortie jeudi 9h
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 pt-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-brand-dark">
                C
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-line-mist text-[10px] font-bold text-ink">
                T
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-line-mist text-[10px] font-bold text-ink">
                L
              </span>
              <span className="text-[10px] text-muted">+1 membre</span>
            </div>
          </div>

          <div className="col-span-12 flex flex-col justify-between p-4 sm:col-span-8">
            <div className="flex items-center justify-between border-b border-line-pale pb-2.5">
              <div>
                <p className="font-heading text-xs font-extrabold text-ink">
                  Salon familial
                </p>
                <p className="text-[10px] text-muted">4 membres connectés</p>
              </div>
              <span className="rounded-full bg-surface-cream px-2.5 py-1 text-[10px] font-semibold text-muted">
                Synchronisé
              </span>
            </div>

            <div className="my-3 flex flex-col gap-2.5">
              <div className="max-w-[85%] self-start rounded-2xl rounded-tl-xs bg-surface-warm px-3.5 py-2">
                <p className="text-[10px] font-bold text-brand-dark">Camille</p>
                <p className="text-xs leading-snug text-ink">
                  J&apos;ai ajouté le lait d&apos;avoine et les tomates à la
                  liste de courses.
                </p>
              </div>

              <div className="max-w-[82%] self-end rounded-2xl rounded-tr-xs bg-brand-dark px-3.5 py-2 text-white">
                <p className="text-[10px] font-bold text-white/80">Thomas</p>
                <p className="text-xs leading-snug">
                  Parfait, j&apos;y passe en rentrant vers 18h15 !
                </p>
              </div>

              <div className="flex items-center gap-2 self-start rounded-xl border border-brand/20 bg-brand-soft/40 px-3 py-1.5 text-[11px] text-ink">
                <span className="h-2 w-2 rounded-full bg-brand" />
                <span>Rappel : sortir les poubelles ce soir à 20h</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-line-linen bg-surface-light px-3 py-2">
              <span className="text-[11px] text-muted">
                Écrire un message au foyer...
              </span>
              <span className="rounded-lg bg-brand-dark px-2.5 py-1 text-[10px] font-bold text-white">
                Envoyer
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Téléphone superposé avec le même ratio exact 19,5:9 (6/13) */}
      <PhoneMockup className="mx-auto mt-6 lg:absolute lg:bottom-0 lg:right-0 lg:mt-0">
        <div>
          <div className="flex items-center justify-between border-b border-line-pale pb-2">
            <div>
              <p className="font-heading text-[11px] font-extrabold text-ink">
                Messagerie
              </p>
              <p className="text-[9.5px] text-muted">Foyer Martin</p>
            </div>
            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[9px] font-bold text-brand-dark">
              En ligne
            </span>
          </div>

          <div className="my-2.5 flex flex-col gap-2">
            <div className="max-w-[90%] self-start rounded-xl rounded-tl-xs bg-surface-warm px-2.5 py-1.5">
              <p className="text-[9px] font-bold text-brand-dark">Camille</p>
              <p className="text-[10.5px] leading-snug text-ink">
                Tu peux prendre du pain aussi ?
              </p>
            </div>

            <div className="max-w-[85%] self-end rounded-xl rounded-tr-xs bg-brand-dark px-2.5 py-1.5 text-white">
              <p className="text-[10.5px] leading-snug">
                C&apos;est noté sur la liste ! ✓
              </p>
            </div>

            <div className="rounded-xl border border-line-soft bg-white px-2.5 py-1.5 shadow-2xs">
              <p className="text-[9.5px] font-bold text-ink">
                Mercredi 17h30 · Basket
              </p>
              <p className="text-[9px] text-muted">Léo · Rappel activé</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-line-linen bg-surface-light px-2.5 py-1.5">
          <span className="text-[9.5px] text-muted">Message...</span>
          <span className="h-4 w-4 rounded-full bg-brand-dark" />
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
