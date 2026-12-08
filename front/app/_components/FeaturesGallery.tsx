"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export interface FeatureGalleryItem {
  id: string;
  title: string;
  shortLabel: string;
  description: string;
  image: string;
}

const FEATURES: FeatureGalleryItem[] = [
  {
    id: "calendrier",
    title: "Calendrier familial",
    shortLabel: "Planning partagé",
    description:
      "Rendez-vous médicaux, entraînements et réunions d'école réunis sur un agenda clair pour toute la maison.",
    image: "/images/feature-calendrier.jpg",
  },
  {
    id: "corvees",
    title: "Répartition des tâches",
    shortLabel: "Corvées",
    description:
      "Attribuez les corvées à chacun selon son rôle dans le foyer et suivez d'un coup d'œil ce qui est fait.",
    image: "/images/feature-taches.jpg",
  },
  {
    id: "courses",
    title: "Listes de courses",
    shortLabel: "Collaboratif",
    description:
      "Notez ce qu'il manque dès qu'un placard se vide : la liste se synchronise pour celui qui passe au magasin.",
    image: "/images/feature-courses.jpg",
  },
  {
    id: "budget",
    title: "Budget du foyer",
    shortLabel: "Comptes communs",
    description:
      "Suivez sereinement les dépenses partagées de la famille ou de la colocation sans tableur compliqué.",
    image: "/images/feature-budget.jpg",
  },
  {
    id: "rappels",
    title: "Rappels",
    shortLabel: "Zéro oubli",
    description:
      "Recevez une alerte au bon moment pour ne plus laisser passer un papier important ou une sortie.",
    image: "/images/feature-rappels.jpg",
  },
  {
    id: "messagerie",
    title: "Messagerie familiale",
    shortLabel: "Espace privé",
    description:
      "Un espace dédié uniquement au foyer pour partager les infos pratiques sans les perdre ailleurs.",
    image: "/images/feature-messagerie.jpg",
  },
];

function FeatureIcon({ id }: { id: string }) {
  switch (id) {
    case "calendrier":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );
    case "corvees":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "courses":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9" cy="21" r="1" />
          <circle cx="20" cy="21" r="1" />
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
        </svg>
      );
    case "budget":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="6" width="20" height="14" rx="2" />
          <path d="M2 10h20M16 14h.01" />
        </svg>
      );
    case "rappels":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
      );
    default:
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
        </svg>
      );
  }
}

export default function FeaturesGallery() {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isPaused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % FEATURES.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [isPaused]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const handleCardSelect = (index: number) => {
    setActiveIndex(index);
    setIsPaused(true);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      setIsPaused(false);
    }, 8000);
  };

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="mt-10 flex flex-col gap-3.5 lg:h-[420px] lg:flex-row"
    >
      {FEATURES.map((feature, index) => {
        const isActive = index === activeIndex;

        return (
          <div
            key={feature.id}
            role="button"
            tabIndex={0}
            aria-expanded={isActive}
            onClick={() => handleCardSelect(index)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleCardSelect(index);
              }
            }}
            onMouseEnter={() => setActiveIndex(index)}
            onFocus={() => {
              setActiveIndex(index);
              setIsPaused(true);
            }}
            onBlur={() => setIsPaused(false)}
            className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl bg-brand-soft/40 p-4 text-left shadow-xs focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-dark motion-safe:transition-[flex-grow,min-height,box-shadow] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isActive
                ? "min-h-[280px] p-5 shadow-md lg:min-h-0 lg:flex-[2.6] lg:p-6"
                : "min-h-[120px] opacity-90 hover:opacity-100 lg:min-h-0 lg:flex-1"
            }`}
          >
            <Image
              src={feature.image}
              alt=""
              fill
              sizes={
                isActive
                  ? "(max-width: 1024px) 100vw, 480px"
                  : "(max-width: 1024px) 100vw, 180px"
              }
              className={`object-cover motion-safe:transition-transform motion-safe:duration-500 ${
                isActive ? "scale-100" : "motion-safe:group-hover:scale-105"
              }`}
            />

            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
                isActive
                  ? "bg-gradient-to-t from-ink/85 via-ink/25 to-black/10"
                  : "bg-gradient-to-t from-ink/80 via-ink/35 to-black/20"
              }`}
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/95 text-brand shadow-[0_4px_12px_rgba(0,0,0,0.14)] backdrop-blur-xs"
              >
                <FeatureIcon id={feature.id} />
              </span>

              {isActive && (
                <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-dark shadow-xs">
                  {feature.shortLabel}
                </span>
              )}
            </div>

            <div className="relative z-10 flex flex-col gap-1.5">
              <span
                className={`font-heading font-extrabold leading-snug text-white ${
                  isActive ? "text-lg lg:text-xl" : "text-sm leading-tight"
                }`}
              >
                {feature.title}
              </span>
              {isActive && (
                <>
                  <p className="max-w-[36ch] text-sm leading-relaxed text-white/90">
                    {feature.description}
                  </p>
                  <Link
                    href={`#${feature.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="mt-1 inline-flex w-fit items-center gap-1 rounded-md text-xs font-bold text-brand-soft underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    Découvrir en détail →
                  </Link>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
