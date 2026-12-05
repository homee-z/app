"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

interface OnboardingSlide {
  id: string;
  label: string;
  headline: string;
  image?: string;
  imageAlt?: string;
  bubbles?: string[];
  isFinal?: boolean;
}

const SLIDES: OnboardingSlide[] = [
  {
    id: "bienvenue",
    label: "Bienvenue",
    headline: "Toute la famille, un seul endroit pour s'organiser.",
    image: "/images/hero-family.jpg",
    imageAlt:
      "Une famille souriante réunie autour de la table de la cuisine au petit déjeuner",
    bubbles: [
      "-right-5 -top-5 h-24 w-24 bg-brand-soft/80",
      "-bottom-4 -left-7 h-28 w-28 bg-brand-soft/60",
    ],
  },
  {
    id: "calendrier",
    label: "Calendrier partagé",
    headline: "Suivez l'agenda de toute la maison en un coup d'œil.",
    image: "/images/feature-calendrier.jpg",
    imageAlt: "Calendrier familial Homee'z",
    bubbles: [
      "-left-9 -top-6 h-36 w-36 bg-brand-soft/65",
      "-bottom-2 -right-5 h-10 w-10 bg-brand/25",
      "right-5 -top-7 h-6 w-6 bg-brand-soft",
    ],
  },
  {
    id: "courses",
    label: "Listes de courses",
    headline: "Ajoutez et cochez vos courses ensemble, même sans réseau.",
    image: "/images/feature-courses.jpg",
    imageAlt: "Listes de courses collaboratives",
    bubbles: [
      "-bottom-7 -right-7 h-32 w-32 bg-brand-soft/75",
      "left-0 -top-6 h-9 w-9 bg-brand/20",
      "-left-8 bottom-8 h-14 w-14 bg-brand-soft/85",
    ],
  },
  {
    id: "corvees",
    label: "Corvées du foyer",
    headline: "Répartissez les tâches du quotidien sans prise de tête.",
    image: "/images/feature-taches.jpg",
    imageAlt: "Répartition des corvées du foyer",
    bubbles: [
      "-right-9 top-6 h-36 w-36 bg-brand-soft/60",
      "-left-6 top-2 h-12 w-12 bg-brand/20",
    ],
  },
  {
    id: "budget",
    label: "Budget du foyer",
    headline: "Suivez sereinement les dépenses communes de la maison.",
    image: "/images/feature-budget.jpg",
    imageAlt: "Suivi du budget familial",
    bubbles: [
      "-bottom-7 -left-8 h-34 w-34 bg-brand-soft/70",
      "right-4 -top-7 h-11 w-11 bg-brand/25",
      "-right-7 bottom-10 h-7 w-7 bg-brand-soft",
    ],
  },
  {
    id: "rappels-messagerie",
    label: "Rappels & messagerie",
    headline: "Ne ratez plus un rappel et échangez dans un espace privé.",
    image: "/images/feature-messagerie.jpg",
    imageAlt: "Rappels et messagerie privée du foyer",
    bubbles: [
      "-right-7 -top-7 h-32 w-32 bg-brand-soft/70",
      "bottom-2 -left-8 h-12 w-12 bg-brand/20",
      "left-6 -bottom-6 h-7 w-7 bg-brand-soft",
    ],
  },
  {
    id: "connexion-inscription",
    label: "C'est parti",
    headline: "Prêt à simplifier le quotidien de votre foyer ?",
    isFinal: true,
  },
];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark";

export default function OnboardingSlider() {
  const router = useRouter();
  const trackRef = useRef<HTMLDivElement>(null);
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const registerRef = useRef<HTMLAnchorElement>(null);

  const [introPhase, setIntroPhase] = useState<"logo" | "fading" | "done">("logo");
  const [activeIndex, setActiveIndex] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  const activeIndexRef = useRef(0);
  const settledIndexRef = useRef(0);
  const pendingTargetRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userNavigatedRef = useRef(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;
    const isMobileUa =
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(
        navigator.userAgent,
      );
    const isDesktopViewport = window.matchMedia("(min-width: 768px)").matches;

    if (!isStandalone && !isMobileUa && isDesktopViewport) {
      router.replace("/");
      return;
    }

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReduced) {
      const immediateTimer = setTimeout(() => setIntroPhase("done"), 0);
      return () => clearTimeout(immediateTimer);
    }

    const fadeTimer = setTimeout(() => setIntroPhase("fading"), 750);
    const doneTimer = setTimeout(() => setIntroPhase("done"), 1200);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [router]);

  const getNearestIndex = useCallback(() => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return 0;
    const raw = Math.round(track.scrollLeft / track.clientWidth);
    return Math.max(0, Math.min(SLIDES.length - 1, raw));
  }, []);

  const redirectDisabledFocus = useCallback((nextIndex: number) => {
    if (nextIndex === 0 && document.activeElement === prevRef.current) {
      nextRef.current?.focus();
    } else if (
      nextIndex === SLIDES.length - 1 &&
      document.activeElement === nextRef.current
    ) {
      registerRef.current?.focus();
    }
  }, []);

  const scrollToSlide = useCallback(
    (targetIndex: number) => {
      const clamped = Math.max(0, Math.min(SLIDES.length - 1, targetIndex));
      const track = trackRef.current;
      if (!track) return;

      userNavigatedRef.current = true;
      pendingTargetRef.current = clamped;
      activeIndexRef.current = clamped;
      setActiveIndex(clamped);
      redirectDisabledFocus(clamped);

      const targetLeft = clamped * track.clientWidth;
      track.scrollTo({
        left: targetLeft,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    },
    [redirectDisabledFocus],
  );

  const handleSettle = useCallback(() => {
    const settled = getNearestIndex();
    pendingTargetRef.current = null;
    activeIndexRef.current = settled;
    setActiveIndex(settled);
    redirectDisabledFocus(settled);

    if (userNavigatedRef.current && settled !== settledIndexRef.current) {
      settledIndexRef.current = settled;
      setAnnouncement(
        `Diapositive ${settled + 1} sur ${SLIDES.length} : ${SLIDES[settled].headline}`,
      );
    } else {
      settledIndexRef.current = settled;
    }
  }, [getNearestIndex, redirectDisabledFocus]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const supportsScrollEnd = "onscrollend" in window;

    const onScroll = () => {
      if (pendingTargetRef.current === null && rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = null;
          userNavigatedRef.current = true;
          const nearest = getNearestIndex();
          if (nearest !== activeIndexRef.current) {
            activeIndexRef.current = nearest;
            setActiveIndex(nearest);
          }
        });
      }

      if (!supportsScrollEnd) {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(handleSettle, 120);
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
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [getNearestIndex, handleSettle]);

  const handlePrevious = () => {
    const base = pendingTargetRef.current ?? activeIndexRef.current;
    if (base > 0) scrollToSlide(base - 1);
  };

  const handleNext = () => {
    const base = pendingTargetRef.current ?? activeIndexRef.current;
    if (base < SLIDES.length - 1) scrollToSlide(base + 1);
  };

  const isLastSlide = activeIndex === SLIDES.length - 1;

  return (
    <div className="relative mx-auto flex h-full w-full max-w-md flex-col justify-between overflow-hidden px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      {introPhase !== "done" && (
        <div
          aria-hidden="true"
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-background transition-opacity duration-450 ${
            introPhase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <Image
            src="/icons/icon.svg"
            alt=""
            width={76}
            height={76}
            priority
            className="h-19 w-19 drop-shadow-sm"
          />
          <span className="font-heading text-3xl font-extrabold tracking-tight text-ink">
            Homee<span className="text-brand">&apos;z</span>
          </span>
        </div>
      )}

      <header className="flex shrink-0 items-center justify-center py-1">
        <span className="font-heading text-lg font-extrabold text-ink">
          Homee<span className="text-brand">&apos;z</span>
        </span>
      </header>

      <section
        aria-roledescription="carousel"
        aria-label="Découvrir Homee'z"
        className="flex min-h-0 flex-1 flex-col justify-between"
      >
        {/* Previous/Next controls kept before the track in DOM order; visually pinned at bottom via order-2 */}
        <div className="order-2 flex shrink-0 flex-col items-center gap-2 pt-2">
          <div className="flex w-full items-center justify-between gap-2">
            <button
              ref={prevRef}
              type="button"
              onClick={handlePrevious}
              disabled={activeIndex === 0}
              aria-label="Diapositive précédente"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-surface-alt disabled:cursor-not-allowed disabled:opacity-35 ${focusRing}`}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>

            <nav
              aria-label="Choisir une diapositive"
              className="flex items-center justify-center gap-0.5"
            >
              {SLIDES.map((slide, index) => {
                const isCurrent = index === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => scrollToSlide(index)}
                    aria-current={isCurrent ? "true" : undefined}
                    aria-label={`${slide.label} (${index + 1} sur ${SLIDES.length})`}
                    className={`inline-flex min-h-7 min-w-7 items-center justify-center rounded-full p-1.5 ${focusRing}`}
                  >
                    <span
                      className={`block h-2 rounded-full transition-all duration-200 ${
                        isCurrent ? "w-6 bg-brand" : "w-2 bg-line-strong"
                      }`}
                    />
                  </button>
                );
              })}
            </nav>

            <button
              ref={nextRef}
              type="button"
              onClick={handleNext}
              disabled={isLastSlide}
              aria-label="Diapositive suivante"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-surface-alt disabled:cursor-not-allowed disabled:opacity-35 ${focusRing}`}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            onClick={() => scrollToSlide(SLIDES.length - 1)}
            aria-hidden={isLastSlide || undefined}
            tabIndex={isLastSlide ? -1 : undefined}
            className={`min-h-9 rounded-lg px-4 text-sm font-semibold text-muted transition-colors hover:text-ink ${
              isLastSlide ? "invisible pointer-events-none" : ""
            } ${focusRing}`}
          >
            Passer
          </button>
        </div>

        <div
          ref={trackRef}
          tabIndex={0}
          role="group"
          aria-label="Présentation des fonctionnalités"
          className={`onboarding-track order-1 min-h-0 flex-1 items-center ${focusRing}`}
        >
          {SLIDES.map((slide, index) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} sur ${SLIDES.length}`}
              className="onboarding-slide flex h-full flex-col items-center justify-center gap-6 px-2 text-center"
            >
              {slide.isFinal ? (
                <>
                  <div className="relative flex h-24 w-24 items-center justify-center rounded-[28px] bg-brand-wash shadow-xs">
                    <Image
                      src="/icons/icon.svg"
                      alt=""
                      width={64}
                      height={64}
                      className="h-16 w-16"
                    />
                  </div>

                  <div className="flex max-w-xs flex-col items-center gap-2">
                    <span className="rounded-full bg-brand-wash px-3 py-1 text-xs font-bold text-brand-dark">
                      {slide.label}
                    </span>
                    <p className="font-heading text-2xl font-extrabold leading-snug text-ink">
                      {slide.headline}
                    </p>
                  </div>

                  <div className="flex w-full max-w-xs flex-col gap-3 pt-1">
                    <Link
                      ref={registerRef}
                      href="/register"
                      className={`inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-brand-dark px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-press ${focusRing}`}
                    >
                      Créer un compte
                    </Link>
                    <Link
                      href="/login"
                      className={`inline-flex min-h-12 w-full items-center justify-center rounded-2xl border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-alt ${focusRing}`}
                    >
                      Se connecter
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <div className="relative h-[min(52vw,230px)] w-[min(52vw,230px)] shrink-0">
                    {(slide.bubbles ?? []).map((bubbleClass, bubbleIdx) => (
                      <div
                        key={bubbleIdx}
                        aria-hidden="true"
                        className={`absolute rounded-full ${bubbleClass}`}
                      />
                    ))}
                    <div className="relative h-full w-full overflow-hidden rounded-full border-[6px] border-brand-soft bg-brand-soft/50 shadow-[0_18px_36px_rgba(32,36,27,0.1)]">
                      {slide.image && (
                        <Image
                          src={slide.image}
                          alt={slide.imageAlt ?? ""}
                          fill
                          sizes="(max-width: 640px) 250px, 260px"
                          priority={index === 0}
                          className="object-cover"
                        />
                      )}
                    </div>
                  </div>

                  <div className="flex max-w-xs flex-col items-center gap-2">
                    <span className="rounded-full bg-brand-wash px-3 py-1 text-xs font-bold text-brand-dark">
                      {slide.label}
                    </span>
                    <p className="font-heading text-xl font-extrabold leading-snug text-ink sm:text-2xl">
                      {slide.headline}
                    </p>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>
      </section>
    </div>
  );
}
