"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

interface UsageSlide {
  id: "famille" | "colocation" | "solo";
  shortLabel: string;
  badge: string;
  title: string;
  summary: string;
  rolesNote: string;
  points: string[];
  ctaLabel: string;
  image: string;
  imageAlt: string;
}

const USAGE_SLIDES: UsageSlide[] = [
  {
    id: "famille",
    shortLabel: "Famille",
    badge: "Famille",
    title: "Coordonnez parents, enfants et agendas croisés",
    summary:
      "Idéal quand il faut gérer l'école, les activités, les gardes alternées ou les rendez-vous médicaux sans rien laisser passer.",
    rolesNote: "Rôles Administrateur (parents), Membre & Invité",
    points: [
      "Un planning commun visible par tous les adultes et grands enfants",
      "Des corvées attribuées clairement pour responsabiliser chacun",
      "Des rappels partagés pour les papiers d'école et affaires à prévoir",
    ],
    ctaLabel: "Créer notre espace famille",
    image: "/images/slide-famille.jpg",
    imageAlt:
      "Parents et enfants souriants réunis autour d'une grande table en chêne pour organiser leur semaine",
  },
  {
    id: "colocation",
    shortLabel: "Colocation",
    badge: "Colocation",
    title: "Partagez le quotidien de l'appart sans prise de tête",
    summary:
      "Conçu pour garder une bonne ambiance à la maison : qui fait le ménage cette semaine, qui rachète quoi et combien on dépense ensemble.",
    rolesNote: "Équilibre entre colocataires sans relances gênantes",
    points: [
      "Listes de courses partagées pour les produits communs",
      "Suivi simple du budget mensuel et des factures de la coloc",
      "Messagerie dédiée pour prévenir des visites ou imprévus",
    ],
    ctaLabel: "Lancer notre colocation",
    image: "/images/slide-colocation.jpg",
    imageAlt:
      "Trois colocataires préparant le repas ensemble avec bonne humeur autour d'un îlot de cuisine lumineux",
  },
  {
    id: "solo",
    shortLabel: "En solo",
    badge: "En solo",
    title: "Centralisez votre maison et vos routines au même endroit",
    summary:
      "Pas besoin de vivre à plusieurs pour alléger votre charge mentale : pilotez votre semaine, vos courses et vos comptes depuis une seule interface.",
    rolesNote: "Tout votre quotidien au clair : agenda, tâches, courses et budget",
    points: [
      "Agenda personnel, tâches de la semaine et rappels du matin",
      "Suivi de votre budget mensuel et de vos listes de courses",
      "Possibilité d'ouvrir un accès limité via le rôle Invité",
    ],
    ctaLabel: "Commencer mon espace perso",
    image: "/images/slide-solo.jpg",
    imageAlt:
      "Jeune femme détendue savourant son café près d'une fenêtre ensoleillée avec son carnet ouvert",
  },
];

const lightFocusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white";

export default function UsageSlider() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const pendingTargetRef = useRef<number | null>(null);
  const settledIndexRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [liveStatus, setLiveStatus] = useState("");
  const [isPaused, setIsPaused] = useState(false);

  const findNearestSlideIndex = useCallback(() => {
    const track = trackRef.current;
    if (!track) return 0;

    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let nearestIndex = 0;
    let minDistance = Number.POSITIVE_INFINITY;

    slideRefs.current.forEach((slideEl, index) => {
      if (!slideEl) return;
      const slideCenter = slideEl.offsetLeft + slideEl.clientWidth / 2;
      const distance = Math.abs(slideCenter - trackCenter);
      if (distance < minDistance) {
        minDistance = distance;
        nearestIndex = index;
      }
    });

    return nearestIndex;
  }, []);

  const handleSettle = useCallback(() => {
    const settled = findNearestSlideIndex();
    pendingTargetRef.current = null;
    setActiveIndex(settled);

    if (settled !== settledIndexRef.current) {
      settledIndexRef.current = settled;
      const slide = USAGE_SLIDES[settled];
      setLiveStatus(
        `Diapositive ${settled + 1} sur ${USAGE_SLIDES.length} : ${slide.shortLabel}`,
      );
    }
  }, [findNearestSlideIndex]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const supportsScrollEnd = "onscrollend" in window;

    const onScroll = () => {
      if (pendingTargetRef.current === null) {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
        }
        rafRef.current = requestAnimationFrame(() => {
          const nearest = findNearestSlideIndex();
          setActiveIndex((prev) => (prev === nearest ? prev : nearest));
          rafRef.current = null;
        });
      }

      if (!supportsScrollEnd) {
        if (settleTimerRef.current) {
          clearTimeout(settleTimerRef.current);
        }
        settleTimerRef.current = setTimeout(handleSettle, 140);
      }
    };

    const onScrollEnd = () => {
      handleSettle();
    };

    track.addEventListener("scroll", onScroll, { passive: true });
    if (supportsScrollEnd) {
      track.addEventListener("scrollend", onScrollEnd);
    }

    return () => {
      track.removeEventListener("scroll", onScroll);
      if (supportsScrollEnd) {
        track.removeEventListener("scrollend", onScrollEnd);
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
      }
    };
  }, [findNearestSlideIndex, handleSettle]);

  const scrollToSlide = useCallback((targetIndex: number) => {
    const track = trackRef.current;
    const targetEl = slideRefs.current[targetIndex];
    if (!track || !targetEl) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    pendingTargetRef.current = targetIndex;
    setActiveIndex(targetIndex);

    track.scrollTo({
      left: targetEl.offsetLeft,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });

    if (prefersReducedMotion) {
      settledIndexRef.current = targetIndex;
      const slide = USAGE_SLIDES[targetIndex];
      setLiveStatus(
        `Diapositive ${targetIndex + 1} sur ${USAGE_SLIDES.length} : ${slide.shortLabel}`,
      );
      pendingTargetRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (isPaused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const interval = setInterval(() => {
      const base = pendingTargetRef.current ?? activeIndex;
      const next = (base + 1) % USAGE_SLIDES.length;
      scrollToSlide(next);
    }, 6000);

    return () => clearInterval(interval);
  }, [activeIndex, isPaused, scrollToSlide]);

  const handleStep = (delta: number) => {
    const base = pendingTargetRef.current ?? activeIndex;
    const next = (base + delta + USAGE_SLIDES.length) % USAGE_SLIDES.length;
    scrollToSlide(next);
  };

  return (
    <section
      id="usages"
      aria-roledescription="carousel"
      aria-labelledby="usages-heading"
      className="relative w-full border-t border-line-soft/80 bg-white text-ink"
    >
      {/* En-tête éditorial épuré */}
      <div className="mx-auto w-full max-w-[1200px] px-6 pb-8 pt-14 lg:pt-16">
        <div className="max-w-[660px]">
          <p className="text-xs font-extrabold uppercase tracking-widest text-brand-dark">
            À chacun son organisation
          </p>
          <h2
            id="usages-heading"
            className="mt-2 font-heading text-[28px] font-extrabold leading-tight text-ink md:text-[38px]"
          >
            Une appli qui s&apos;adapte à votre foyer, pas l&apos;inverse
          </h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-muted">
            Famille nombreuse ou recomposée, colocation ou quotidien en solo : retrouvez les mêmes outils essentiels,
            ajustés à votre mode de vie.
          </p>
        </div>
      </div>

      {/* Piste plein écran horizontale avec scroll-snap natif */}
      <div
        className="relative bg-ink"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
      >
        {/* Contrôles discrets Précédent / Suivant avant la piste dans l'ordre DOM */}
        <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 mx-auto flex w-full max-w-[1200px] justify-end px-6">
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-ink/50 p-1 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label="Usage précédent"
              className={`inline-flex h-8 w-8 cursor-pointer touch-manipulation items-center justify-center rounded-full text-sm font-semibold text-white/80 transition-colors hover:bg-white/15 hover:text-white ${lightFocusRing}`}
            >
              <span aria-hidden="true">←</span>
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label="Usage suivant"
              className={`inline-flex h-8 w-8 cursor-pointer touch-manipulation items-center justify-center rounded-full text-sm font-semibold text-white/80 transition-colors hover:bg-white/15 hover:text-white ${lightFocusRing}`}
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          tabIndex={0}
          role="group"
          aria-label="Aperçu des modes de vie Homee'z"
          className={`flex touch-manipulation snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden ${lightFocusRing}`}
        >
          {USAGE_SLIDES.map((slide, index) => (
            <div
              key={slide.id}
              ref={(el) => {
                slideRefs.current[index] = el;
              }}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} sur ${USAGE_SLIDES.length} : ${slide.badge}`}
              className="relative min-h-[540px] w-full flex-[0_0_100%] snap-center overflow-hidden sm:min-h-[580px] lg:min-h-[640px]"
            >
              <Image
                src={slide.image}
                alt={slide.imageAlt}
                fill
                sizes="100vw"
                className="object-cover object-center"
              />

              {/* Voile chaleureux pour garantir la lisibilité du texte sans masquer les visages */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-linear-to-t from-ink/95 via-ink/70 to-ink/25 lg:bg-linear-to-r lg:from-ink/92 lg:via-ink/68 lg:to-ink/15"
              />

              <div className="relative z-10 mx-auto flex h-full w-full max-w-[1200px] flex-col justify-end px-6 pb-20 pt-16 lg:justify-center lg:pb-20 lg:pt-12">
                <div className="flex max-w-[540px] flex-col items-start gap-4">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
                    <span className="inline-flex rounded-full border border-white/25 bg-white/10 px-3 py-0.5 text-white/90 backdrop-blur-xs">
                      {slide.badge}
                    </span>
                  </div>

                  <h3 className="font-heading text-2xl font-extrabold leading-tight text-white sm:text-3xl md:text-[38px]">
                    {slide.title}
                  </h3>

                  <p className="text-[15px] leading-relaxed text-white/90 sm:text-base">
                    {slide.summary}
                  </p>

                  <ul className="mt-1 flex flex-col gap-2.5 text-[14px] text-white/95">
                    {slide.points.map((point) => (
                      <li
                        key={point}
                        className="border-l-2 border-brand-soft pl-3 leading-snug"
                      >
                        {point}
                      </li>
                    ))}
                  </ul>

                  <p className="text-xs font-semibold text-brand-soft">
                    {slide.rolesNote}
                  </p>

                  <Link
                    href="/register"
                    className={`mt-1 inline-flex min-h-12 items-center rounded-xl bg-white px-6 py-3 text-sm font-bold text-ink shadow-md transition-colors hover:bg-brand-soft ${lightFocusRing}`}
                  >
                    {slide.ctaLabel} →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Marqueurs discrets en bas du slider (>= 28px de zone cliquable) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 mx-auto flex w-full max-w-[1200px] items-center justify-between px-6">
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-ink/65 px-2.5 py-1 backdrop-blur-sm">
            {USAGE_SLIDES.map((slide, index) => {
              const isCurrent = activeIndex === index;
              return (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Aller à ${slide.shortLabel}`}
                  aria-current={isCurrent ? "true" : undefined}
                  onClick={() => scrollToSlide(index)}
                  className={`flex h-7 min-w-7 cursor-pointer touch-manipulation items-center justify-center rounded-full px-1 ${lightFocusRing}`}
                >
                  <span
                    aria-hidden="true"
                    className={`block h-2 rounded-full transition-all ${
                      isCurrent
                        ? "w-8 border border-white bg-white"
                        : "w-2 bg-white/45 hover:bg-white/75"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {liveStatus}
      </p>
    </section>
  );
}

