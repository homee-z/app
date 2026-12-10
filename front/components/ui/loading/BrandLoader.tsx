export type LoaderFeature =
  | "courses"
  | "corvees"
  | "budget"
  | "rappels"
  | "chat"
  | "parametres"
  | "default";

type FeatureLoaderConfig = {
  image: string;
  alt: string;
  tips: string[];
};

const FEATURE_CONFIG: Record<LoaderFeature, FeatureLoaderConfig> = {
  courses: {
    image: "/images/feature-courses.jpg",
    alt: "Panier de courses fraîches pour le foyer",
    tips: [
      "Pensez aux essentiels de la semaine : pain, lait, fruits frais…",
      "Cochez les articles en rayon : tout le foyer voit la liste en direct.",
      "Liez une liste de courses à une corvée pour ne rien oublier.",
    ],
  },
  corvees: {
    image: "/images/feature-taches.jpg",
    alt: "Organisation des tâches ménagères à la maison",
    tips: [
      "Répartissez les tâches de la semaine équitablement entre chacun.",
      "Visualisez ce qui reste à faire aujourd'hui et validez en un clic.",
      "Associez une liste de courses à une corvée pour tout préparer d'un coup.",
    ],
  },
  budget: {
    image: "/images/feature-budget.jpg",
    alt: "Suivi du budget du foyer",
    tips: [
      "Notez vos dépenses communes pour garder les comptes au clair.",
      "Repérez en un coup d'œil qui a payé quoi ce mois-ci.",
      "Filtrez par catégorie pour anticiper les prochaines échéances.",
    ],
  },
  rappels: {
    image: "/images/feature-rappels.jpg",
    alt: "Rappels et notifications du quotidien",
    tips: [
      "Programmez un rappel ponctuel ou récurrent pour ne rien laisser passer.",
      "Assignez un rappel à un membre précis ou à tout le foyer.",
      "Recevez une notification push au bon moment sur votre appareil.",
    ],
  },
  chat: {
    image: "/images/feature-messagerie.jpg",
    alt: "Messagerie privée du foyer",
    tips: [
      "Prévenez la maison d'un imprévu ou d'un achat de dernière minute.",
      "Toutes vos discussions familiales au même endroit, sans bruit extérieur.",
      "Échangez en direct avec tous les membres connectés du foyer.",
    ],
  },
  parametres: {
    image: "/images/hero-family.jpg",
    alt: "Espace Homee'z du foyer",
    tips: [
      "Personnalisez votre profil, votre foyer et vos notifications push.",
      "Activez la double authentification (2FA) et vérifiez vos appareils.",
    ],
  },
  default: {
    image: "/images/feature-calendrier.jpg",
    alt: "Calendrier partagé du foyer",
    tips: [
      "Retrouvez votre journée, vos corvées et vos prochains rendez-vous.",
      "Calendrier, courses, tâches, budget et rappels réunis au même endroit.",
      "Partagez l'organisation du foyer pour alléger la charge mentale.",
    ],
  },
};

type BrandLoaderProps = {
  label?: string;
  feature?: LoaderFeature;
  fullScreen?: boolean;
  className?: string;
};

export function BrandLoader({
  label = "Chargement de votre espace…",
  feature = "default",
  fullScreen = false,
  className = "",
}: BrandLoaderProps) {
  const config = FEATURE_CONFIG[feature];
  const tipAnimClass =
    config.tips.length === 2 ? "animate-loader-tip-2" : "animate-loader-tip-3";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center px-6 py-12 text-center ${
        fullScreen ? "min-h-dvh bg-background" : "min-h-[72dvh]"
      } ${className}`}
    >
      <div className="animate-soft-rise flex w-full max-w-md flex-col items-center gap-8">
        {/* Image organique + blobs flottants (sans cadre) */}
        <div className="relative mx-auto h-56 w-56 sm:h-68 sm:w-68">
          <div
            aria-hidden="true"
            className="animate-loader-float absolute -right-4 -top-5 h-20 w-20 rounded-[45%_55%_60%_40%/50%_45%_55%_50%] bg-brand-soft/80"
          />
          <div
            aria-hidden="true"
            className="animate-loader-float absolute -bottom-4 -left-5 h-24 w-24 rounded-full bg-brand-soft/65 [animation-delay:700ms]"
          />
          <div className="relative h-full w-full overflow-hidden rounded-[46%_54%_52%_48%/48%_44%_56%_52%] border-[6px] border-brand-soft bg-brand-soft/50 shadow-[0_24px_48px_rgba(32,36,27,0.1)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={config.image}
              alt={config.alt}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Texte qui change en CSS pur (fonctionne même avant l'hydratation JS) */}
        <div className="grid min-h-[3.25rem] w-full max-w-sm place-items-center">
          {config.tips.map((tip, idx) => (
            <p
              key={tip}
              style={{ animationDelay: `${idx * 2500}ms` }}
              className={`col-start-1 row-start-1 text-[15px] font-medium leading-relaxed text-ink-strong ${tipAnimClass} ${
                idx > 0 ? "motion-reduce:hidden" : ""
              }`}
            >
              {tip}
            </p>
          ))}
        </div>

        {/* Animation de chargement en dessous */}
        <div className="flex flex-col items-center gap-2.5">
          <div
            aria-hidden="true"
            className="h-1.5 w-44 overflow-hidden rounded-full bg-brand-soft/75"
          >
            <div className="animate-loader-bar h-full w-2/5 rounded-full bg-gradient-to-r from-brand to-brand-dark" />
          </div>
          <p className="text-xs font-medium text-ink-faint">{label}</p>
        </div>
      </div>
    </div>
  );
}
